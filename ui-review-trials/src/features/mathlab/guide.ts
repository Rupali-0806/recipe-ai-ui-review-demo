// How Rai teaches a MathLab problem — worked out from the problem data alone,
// so it works the same for all 378 problems, offline:
//
//   explain()   "Understand the question": the story as numbered sentences,
//               what we know (the given values, with the words they come
//               from), what we need to find, and the plan (one line a step).
//   hintLine()  The hint ladder for one box, asked as questions:
//               1 → what this box is for, 2 → a guiding question for the box
//               type, 3+ → narrow to two chips (see narrowPair).
//   praise()    Specific praise for a correct box, naming the reasoning.
//
// Rai guides but never solves: no line for a box may contain a result that
// the student hasn't built yet, or the final answer (checked over every
// problem by the scratchpad script; `mask` is the safety net).
import type { Chart, MathLabProblem, Step } from "./types";

export type SlotId = string; // "s0-in1", "s0-op", "s0-out", "answer"
export type Mark = "ok" | "bad";

export const norm = (s: string) => s.trim().replace(/\s+/g, " ");
export const ARITHMETIC = ["+", "−", "×", "÷"];
export const isOrdered = (op: string, ordered?: boolean) => ordered ?? (op === "−" || op === "÷");

export function slotOrder(p: MathLabProblem) {
  const slots: { id: SlotId; expect: string; step: number }[] = [];
  p.steps.forEach((s, i) => {
    s.inputs.forEach((v, k) => slots.push({ id: `s${i}-in${k}`, expect: v, step: i }));
    slots.push({ id: `s${i}-op`, expect: s.op, step: i });
    slots.push({ id: `s${i}-out`, expect: s.output, step: i });
  });
  slots.push({ id: "answer", expect: p.answer, step: p.steps.length });
  return slots;
}

/** Grading of every box (filled or not): "ok" only for a right value. */
export function grade(p: MathLabProblem, placed: Record<SlotId, string>): Record<SlotId, Mark> {
  const marks: Record<SlotId, Mark> = {};
  p.steps.forEach((s, i) => {
    const got = s.inputs.map((_, k) => placed[`s${i}-in${k}`]);
    if (isOrdered(s.op, s.ordered)) {
      s.inputs.forEach((v, k) => { marks[`s${i}-in${k}`] = got[k] && norm(got[k]) === norm(v) ? "ok" : "bad"; });
    } else {
      const owed = s.inputs.map(norm);
      got.forEach((g, k) => {
        const at = g ? owed.indexOf(norm(g)) : -1;
        if (at >= 0) owed.splice(at, 1);
        marks[`s${i}-in${k}`] = at >= 0 ? "ok" : "bad";
      });
    }
    marks[`s${i}-op`] = placed[`s${i}-op`] && norm(placed[`s${i}-op`]) === norm(s.op) ? "ok" : "bad";
    marks[`s${i}-out`] = placed[`s${i}-out`] && norm(placed[`s${i}-out`]) === norm(s.output) ? "ok" : "bad";
  });
  marks.answer = placed.answer && norm(placed.answer) === norm(p.answer) ? "ok" : "bad";
  return marks;
}

/** An input equal to an earlier step's output is that step's edge. When a
 *  step takes the same value twice, only the first copy is the edge. */
export function sourceStep(p: MathLabProblem, i: number, k: number) {
  const value = norm(p.steps[i].inputs[k]);
  if (p.steps[i].inputs.slice(0, k).some((v) => norm(v) === value)) return -1;
  for (let j = i - 1; j >= 0; j--) if (norm(p.steps[j].output) === value) return j;
  return -1;
}

export type Box =
  | { kind: "in"; id: SlotId; step: number; k: number }
  | { kind: "op" | "out"; id: SlotId; step: number }
  | { kind: "answer"; id: SlotId; step: number };

export function parseBox(p: MathLabProblem, id: SlotId): Box {
  if (id === "answer") return { kind: "answer", id, step: p.steps.length };
  const [, si, part] = id.match(/^s(\d+)-(in\d+|op|out)$/)!;
  if (part === "op" || part === "out") return { kind: part, id, step: +si };
  return { kind: "in", id, step: +si, k: +part.slice(2) };
}

// ── Whole-token search ──────────────────────────────────────────────────────
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Matches `value` as a whole token: "4" is not inside "14", "4/12" or "4.5". */
export const tokenRe = (value: string, flags = "i") =>
  new RegExp(`(?<![A-Za-z0-9./])${esc(norm(value))}(?![A-Za-z0-9]|[./]\\d)`, flags);
export const hasToken = (line: string, value: string) => !!norm(value) && tokenRe(value).test(line);
/** Blanks out each value (whole tokens) — the safety net that keeps a result out of a line. */
export function mask(line: string, values: string[]) {
  let out = line;
  for (const v of [...values].sort((a, b) => b.length - a.length)) if (norm(v)) out = out.replace(tokenRe(v, "gi"), "___");
  return out;
}

// ── Sentences ───────────────────────────────────────────────────────────────
export function splitSentences(text: string): string[] {
  // A new sentence starts after . ? ! (and a closing quote), with a capital,
  // a quote or a number next — but not after an abbreviation like "Rs.".
  return norm(text).split(/(?<=(?<!\b(?:Rs|e\.g|i\.e|approx|No|vs))[.?!]["”]?)\s+(?=[A-Z0-9"“(])/).map((s) => s.trim()).filter(Boolean);
}

const ASK = /^(how|what|which|who|when|where|why|find|state|show|explain|calculate|work out|write|give|decide|is|are|does|do|can|could|would|will|should|classify|compare|draw|plot|list|name|label|estimate|identify|convert|express|simplify|order|arrange|round|check|choose|complete|determine|define|describe|predict|record|sort|justify|suggest|tell|construct|mark|prove|verify|form|sketch|represent|make|predict|interpret|solve|graph|test|shade|mention|organise|organize|present|read|reflect|rotate|translate|measure|count|place|locate|join|then|extend|group)\b/i;
const ASK_INSIDE = /\b(find|estimate|calculate|work out|identify|explain|state|decide)\b/i;
export const isQuestion = (s: string) => /\?["”]?$/.test(s) || ASK.test(s) || ASK_INSIDE.test(s);

// ── What we know ────────────────────────────────────────────────────────────
export type Known = {
  value: string;
  /** Words around the value where it was found (the value itself excluded). */
  before: string;
  after: string;
  where: "question" | "chart" | "plan" | "none";
};

function snippetAround(source: string, value: string): { before: string; after: string } | null {
  const m = tokenRe(value).exec(source);
  if (!m) return null;
  // The clause holding the value: up to the nearest ; . ? ! on either side.
  const left = source.slice(0, m.index);
  const right = source.slice(m.index + m[0].length);
  const lStart = Math.max(...[";", ". ", "? ", "! "].map((c) => left.lastIndexOf(c)).map((x) => (x < 0 ? -1 : x)));
  const clauseL = left.slice(lStart + 1);
  const rEnds = [";", ". ", "? ", "! "].map((c) => right.indexOf(c)).filter((x) => x >= 0);
  let clauseR = right.slice(0, rEnds.length ? Math.min(...rEnds) : right.length).replace(/[.?!]$/, "");
  const bw = clauseL.trim().split(/\s+/).filter(Boolean);
  const aw = clauseR.trim().split(/\s+/).filter(Boolean);
  const before = (bw.length > 4 ? "…" : "") + bw.slice(-4).join(" ");
  clauseR = aw.slice(0, 4).join(" ") + (aw.length > 4 ? "…" : "");
  return { before: before.trim(), after: clauseR.replace(/[,:]$/, "").trim() };
}

function fromChart(chart: Chart | undefined, value: string): { before: string; after: string } | null {
  if (!chart) return null;
  const v = norm(value);
  const eq = (x: string | number) => norm(String(x)) === v;
  switch (chart.kind) {
    case "bar": { const i = chart.values.findIndex(eq); return i >= 0 ? { before: `the chart: ${chart.categories[i]} —`, after: "" } : null; }
    case "doubleBar":
      for (const s of chart.series) { const i = s.values.findIndex(eq); if (i >= 0) return { before: `the chart: ${s.name}, ${chart.categories[i]} —`, after: "" }; }
      return null;
    case "pictograph": { const i = chart.symbols.findIndex(eq); return i >= 0 ? { before: `the pictograph: ${chart.categories[i]} —`, after: "symbols" } : null; }
    case "histogram": {
      const i = chart.values.findIndex(eq);
      if (i >= 0) return { before: `the chart: the ${chart.edges[i]}–${chart.edges[i + 1]} bar —`, after: "" };
      return chart.edges.some(eq) ? { before: "the chart:", after: "(a class edge)" } : null;
    }
    case "line": {
      const i = chart.ys.findIndex(eq);
      if (i >= 0) return { before: `the graph: at ${chart.xs[i]} —`, after: "" };
      return chart.xs.some(eq) ? { before: "the graph:", after: `on the ${chart.xLabel ?? "bottom axis"}` } : null;
    }
    case "pie": { const s = chart.slices.find((x) => eq(x.value) || x.label.includes(v)); return s ? { before: "the pie chart:", after: `(${s.label})` } : null; }
    case "grid": {
      const pt = chart.points.find((q) => eq(q.x) || eq(q.y) || (q.label && eq(q.label)));
      return pt ? { before: "the grid:", after: pt.label ? `(point ${pt.label})` : "" } : null;
    }
    case "table":
      for (const row of chart.rows) {
        const c = row.findIndex(eq);
        if (c >= 0) return { before: `the table: ${row[0]}${c > 0 ? `, ${chart.headers[c]}` : ""} —`, after: "" };
      }
      return null;
  }
}

// ── Kid words for the operations ───────────────────────────────────────────
export const OP_KID: Record<string, { ing: string; verb: string; praise: string }> = {
  "+": { ing: "putting together", verb: "put together", praise: "putting amounts together means +" },
  "−": { ing: "taking away (finding the difference)", verb: "take away from each other", praise: "taking away, or finding a difference, means −" },
  "×": { ing: "making equal groups of", verb: "multiply", praise: "equal groups of the same size means ×" },
  "÷": { ing: "sharing equally (how many in each)", verb: "divide", praise: "sharing equally, or how many in each, means ÷" },
};
const CUES: Record<string, RegExp> = {
  "+": /\b(add(?:ed|ing)?|altogether|in all|in total|total|sum|together|combined|plus)\b/i,
  "−": /\b(take(?:s|n)? (?:\S+ )?away|subtract\w*|difference|left|remain\w*|fewer|less|minus|missing|more than)\b/i,
  "×": /\b(times|multipl\w*|groups? of|each|per|every|of)\b/i,
  "÷": /\b(divid\w*|shar\w*|split|equally|average|each|per|over)\b/i,
};

function genericSay(s: Step) {
  switch (s.op) {
    case "+": return "Add these values together.";
    case "−": return "Take one value away from the other.";
    case "×": return "Multiply these values.";
    case "÷": return "Divide one value by the other.";
    default: return `Use the rule “${s.op}” on the values above it.`;
  }
}

// ── The explanation ─────────────────────────────────────────────────────────
export type PlanPart = { text: string } | { ref: number };
/** `parts`/`spoken`: the plan as read before building (earlier results shown
 *  as "result of step j"); `live`: what Rai says when the step starts, once
 *  the earlier results are on the board. */
export type PlanLine = { step: number; parts: PlanPart[]; spoken: string; live: string; generic: boolean };
export type Explanation = {
  sentences: string[];
  story: string[];
  questions: string[];
  knowns: Known[];
  plan: PlanLine[];
  /** Values shown as givens (never protected: they're in the question). */
  givens: Set<string>;
};

/** Results the student hasn't built yet when working in `step` (0-based;
 *  steps.length = the answer box): this step's and later steps' outputs, and
 *  the answer — minus anything the question gives or an earlier step shows. */
export function protectedFor(p: MathLabProblem, ex: Explanation, step: number): string[] {
  const visible = new Set<string>([...ex.givens, ...p.steps.slice(0, step).map((s) => norm(s.output))]);
  (p.steps[step]?.inputs ?? []).forEach((v) => visible.add(norm(v)));
  const out = p.steps.slice(step).map((s) => norm(s.output)).filter((v) => !visible.has(v));
  return [...new Set([...out, norm(p.answer)])];
}

export function explain(p: MathLabProblem): Explanation {
  const sentences = splitSentences(p.text);
  let questions = sentences.filter(isQuestion);
  if (!questions.length) questions = sentences.slice(-1);
  let story = sentences.filter((s) => !questions.includes(s));
  if (!story.length) story = sentences.slice(0, 1);

  // Given values: step inputs that aren't an earlier step's output.
  const seen = new Set<string>();
  const knowns: Known[] = [];
  p.steps.forEach((s, i) => s.inputs.forEach((v, k) => {
    const value = norm(v);
    if (sourceStep(p, i, k) >= 0 || seen.has(value.toLowerCase())) return;
    seen.add(value.toLowerCase());
    let snip = snippetAround(p.text, value), where: Known["where"] = "question";
    if (!snip) { snip = fromChart(p.chart, value); where = "chart"; }
    if (!snip) { snip = snippetAround(s.say, value); where = "plan"; }
    if (!snip) { snip = { before: "", after: "" }; where = "none"; }
    knowns.push({ value, ...snip, where });
  }));
  const givens = new Set(knowns.map((k) => k.value));

  const allOut = p.steps.map((s) => norm(s.output));
  const plan: PlanLine[] = p.steps.map((s, i) => {
    // A line that would say its own result (or a later one, or the answer) is
    // replaced by a plain description of the operation.
    const own = [...allOut.slice(i).filter((v) => !givens.has(v) && !allOut.slice(0, i).includes(v)
      && !s.inputs.map(norm).includes(v)), norm(p.answer)];
    const generic = own.some((v) => hasToken(s.say, v));
    const base = generic ? genericSay(s) : s.say;
    // Earlier results become "result of step j" chips: the plan is read before
    // anything is built, so it mustn't give those away either.
    const refs: { at: number; len: number; j: number }[] = [];
    for (let j = 0; j < i; j++) {
      const v = allOut[j];
      if (givens.has(v)) continue;
      const re = tokenRe(v, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(base))) refs.push({ at: m.index, len: m[0].length, j });
    }
    refs.sort((a, b) => a.at - b.at || b.len - a.len);
    const parts: PlanPart[] = [];
    let cur = 0;
    for (const r of refs) {
      if (r.at < cur) continue;
      parts.push({ text: base.slice(cur, r.at).replace(/\b(the|a) $/i, "") }, { ref: r.j });
      cur = r.at + r.len;
    }
    parts.push({ text: base.slice(cur) });
    const spoken = parts.map((x) => ("ref" in x ? `the result of step ${x.ref + 1}` : x.text)).join("");
    return { step: i, parts: parts.filter((x) => !("text" in x) || x.text), spoken, live: base, generic };
  });

  return { sentences, story, questions, knowns, plan, givens };
}

// ── The hint ladder ─────────────────────────────────────────────────────────
const isNumberish = (v: string) => /^[\d\s.,/−-]+$/.test(v);
/** The words around a value with the value blanked out. Words from a
 *  not-yet-built result onwards are dropped, so the quote can't give it away. */
function blankWith(k: Pick<Known, "before" | "after">, hide: string[]) {
  const bad = (w: string) => hide.some((v) => hasToken(w, v));
  let before = k.before.split(" "), after = k.after.split(" ");
  const cutB = before.map(bad).lastIndexOf(true);
  if (cutB >= 0) before = ["…", ...before.slice(cutB + 1)];
  const cutA = after.findIndex(bad);
  if (cutA >= 0) after = [...after.slice(0, cutA), "…"];
  const join = (xs: string[]) => xs.join(" ").replace(/^…\s*…/, "…").replace(/…\s*…$/, "…").trim();
  return `“${[join(before), "___", join(after)].filter((x) => x && x !== "…" || x === "___").join(" ")}”`;
}
const andList = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function opExpr(s: Step) {
  if (ARITHMETIC.includes(s.op)) return `${s.inputs.join(` ${s.op} `)} = ?`;
  return null;
}

function cueFor(p: MathLabProblem, ex: Explanation, s: Step): string | null {
  const re = CUES[s.op];
  if (!re) return null;
  for (const src of [ex.plan[p.steps.indexOf(s)]?.live ?? "", p.text]) {
    const m = re.exec(src);
    if (!m) continue;
    const words = src.slice(0, m.index).trim().split(/\s+/).slice(-2).join(" ");
    const after = src.slice(m.index + m[0].length).trim().split(/\s+/).slice(0, 2).join(" ");
    return `…${[words, m[0], after].filter(Boolean).join(" ").replace(/[.,;:?!]+$/, "")}…`;
  }
  return null;
}

/** The ladder line for `box` at `level` (1, 2, 3+). `owed` is what the box
 *  would accept now (for an any-order step, the inputs not yet used). */
export function hintLine(p: MathLabProblem, ex: Explanation, box: Box, level: number, owed: string[]): string {
  let line = rawHint(p, ex, box, level, owed);
  // Never name the chip that goes here (for a rule, its words)…
  if (box.kind === "in" || box.kind === "answer" || (box.kind === "op" && !ARITHMETIC.includes(norm(owed[0] ?? "")))) line = mask(line, owed);
  // …and never give away a result that isn't built yet. The step's own input
  // values are already on the board, so they're left whole.
  // "Step 3" is a step number, not a value.
  const held: string[] = [];
  const hold = (t: string) => `\uE000${held.push(t) - 1}\uE001`;
  line = line.replace(/\b[Ss]teps? \d+/g, hold);
  const keep = box.kind === "out" ? p.steps[box.step].inputs.map(norm).filter((v) => v.length > 2) : [];
  for (const v of keep.sort((a, b) => b.length - a.length)) line = line.split(v).join(hold(v));
  line = mask(line, protectedFor(p, ex, box.step));
  return line.replace(/\uE000(\d+)\uE001/g, (_, i) => held[+i]);
}

export function rawHint(p: MathLabProblem, ex: Explanation, box: Box, level: number, owed: string[]): string {
  const n = box.step + 1;
  const s = p.steps[box.step];
  const planLine = ex.plan[box.step]?.spoken ?? "";
  const question = ex.questions.join(" ");

  if (level >= 3) {
    const lead = "Let's narrow it down. I've lit up two chips in orange, and one of them belongs in this box.";
    if (box.kind === "out") { const e = opExpr(s); return e ? `${lead} Work out ${e.replace(/ = \?$/, "")} first, then pick the chip that matches.` : `${lead} Use the rule “${s.op}” on the values above, then pick the chip that matches.`; }
    if (box.kind === "answer") return `${lead} It's the one that says the same thing as your last result box.`;
    if (box.kind === "op") return `${lead} It's the one that does what this step's plan says to do with the values above it.`;
    if (box.kind === "in" && sourceStep(p, box.step, box.k) >= 0) return `${lead} Follow the arrow up to step ${sourceStep(p, box.step, box.k) + 1} — it's the result you built there.`;
    return `${lead} It's a value written in the question.`;
  }

  switch (box.kind) {
    case "in": {
      const src = sourceStep(p, box.step, box.k);
      if (src >= 0) {
        return level === 1
          ? `This box takes the result you found in step ${src + 1} — the arrow brings it down into step ${n}.`
          : `Look at the result box at the bottom of step ${src + 1}, and place the same value here.`;
      }
      if (level === 1) {
        return `This top box holds something we already know. Step ${n}'s plan: ${mask(planLine, s.inputs)}`;
      }
      const ks = owed.map((v) => ex.knowns.find((k) => k.value.toLowerCase() === norm(v).toLowerCase()))
        .filter((k): k is Known => !!k && k.where !== "none" && !!(k.before || k.after));
      const what = owed.every(isNumberish) ? "number" : "value";
      if (!ks.length) return `Step ${n} starts from a ${what} given in the question. You'll find it in the “What we know” list.`;
      const hide = protectedFor(p, ex, box.step);
      const blank = (k: Known) => blankWith(k, hide);
      const where = ks[0].where === "question" ? "the question" : ks[0].where === "chart" ? "the chart" : "the plan";
      if (ks.length === 1) return `This ${what} comes from ${where}: ${blank(ks[0])}. Find it in the “What we know” list and place it here.`;
      return `These ${what}s come from ${where}: ${andList(ks.slice(0, 3).map(blank))}. Any one of them goes here — find them in the “What we know” list.`;
    }
    case "op": {
      if (level === 1) return `The middle box is the operation — it tells us what to do with the values above it. Step ${n}'s plan says what that is.`;
      if (ARITHMETIC.includes(s.op)) {
        const cue = cueFor(p, ex, s);
        return `An operation either puts values together, takes one away, makes equal groups, or shares equally. ${cue ? `The words “${cue}” tell us which one this step needs.` : `Step ${n}'s plan tells us which one this step needs.`} Pick the sign that matches.`;
      }
      return `This step uses a rule, not + − × or ÷. Pick the rule chip that does what the plan says: ${planLine}`;
    }
    case "out": {
      if (level === 1) return "The bottom box is the result — what you get when you do the operation to the values above it.";
      const e = opExpr(s);
      if (e) return `Work out ${e.replace(/ = \?$/, "")} on paper or in your head, then place your answer here.`;
      return `Use the rule “${s.op}” on ${andList(s.inputs)}, then place what you get here.`;
    }
    case "answer":
      return level === 1
        ? `The answer box answers the question: “${question}”`
        : "The last box of the graph tells us the answer. Pick the answer chip that says the same thing.";
  }
}

/** The right chip and one plausible wrong one, for the third miss. */
export function narrowPair(p: MathLabProblem, ex: Explanation, box: Box, owed: string[], tried: string[],
  tray: { values: string[]; ops: string[]; answers: string[] }): [string, string] | null {
  const right = norm(owed[0] ?? "");
  if (!right) return null;
  const no = new Set([...owed, ...tried].map((x) => norm(x)));
  // Prefer a wrong chip of the same kind (a number for a number), so the choice is a real one.
  const shape = (x: string) => isNumberish(x) ? "n" : /[=x]/.test(x) && /\d/.test(x) ? "e" : "w";
  const pick = (xs: string[]) => {
    const ok = xs.map(norm).filter((x) => !no.has(x) && x !== right);
    return ok.find((x) => shape(x) === shape(right)) ?? ok[0];
  };
  let wrong: string | undefined;
  if (box.kind === "answer") wrong = pick([...p.answerDistractors, ...tray.answers]);
  else if (box.kind === "op") {
    const swap: Record<string, string> = { "+": "×", "×": "+", "−": "+", "÷": "×" };
    wrong = pick([...(swap[right] ? [swap[right]] : []), ...p.distractors.filter((d) => tray.ops.includes(norm(d))), ...tray.ops]);
  } else if (box.kind === "out") {
    wrong = pick([...p.distractors.filter((d) => tray.values.includes(norm(d))), ...tray.values]);
  } else {
    wrong = pick([...ex.knowns.map((k) => k.value), ...p.distractors.filter((d) => tray.values.includes(norm(d))), ...tray.values]);
  }
  return wrong ? [right, wrong] : null;
}

/** Praise for a correct box that names the reasoning. `nth` varies the wording. */
export function praise(p: MathLabProblem, ex: Explanation, box: Box, value: string, nth: number, stepInputsDone: boolean): string {
  const pickOf = (xs: string[]) => xs[nth % xs.length];
  const s = p.steps[box.step];
  switch (box.kind) {
    case "in": {
      const src = sourceStep(p, box.step, box.k);
      if (src >= 0) return pickOf([
        `Yes — the result of step ${src + 1} flows down into step ${box.step + 1}.`,
        `Right — step ${src + 1}'s result is what this step needs.`,
        `That's it. You followed the arrow from step ${src + 1}.`,
      ]);
      if (stepInputsDone && s.inputs.length > 1 && !isOrdered(s.op, s.ordered)) {
        return `Yes — ${andList(s.inputs)} are the values we ${OP_KID[s.op]?.verb ?? `use for “${s.op}”`} in this step.`;
      }
      const k = ex.knowns.find((x) => x.value.toLowerCase() === norm(value).toLowerCase());
      if (k && k.where === "question" && (k.before || k.after)) {
        const ctx = `“${[k.before, value, k.after].filter(Boolean).join(" ")}”`;
        return pickOf([
          `Yes — ${value} comes straight from the question: ${ctx}.`,
          `That's it. The question tells us ${ctx}.`,
          `Right — ${value} is what we know from ${ctx}.`,
        ]);
      }
      return pickOf([`Yes — ${value} is a value this step needs.`, `Right — ${value} goes in here.`, `That's it — ${value} is what we know.`]);
    }
    case "op":
      if (OP_KID[s.op]) return pickOf([`Yes — ${OP_KID[s.op].praise}.`, `Right! This step is ${OP_KID[s.op].ing}, so it's ${s.op}.`]);
      return pickOf([`Yes — this step uses the rule “${s.op}”.`, `Right — “${s.op}” is the rule for this step.`]);
    case "out": {
      const e = opExpr(s);
      const lead = pickOf(["Spot on!", "Well worked out!", "Exactly!"]);
      return e ? `${lead} ${e.replace("?", s.output)}. Step ${box.step + 1} done!` : `${lead} “${s.op}” gives ${s.output}. Step ${box.step + 1} done!`;
    }
    case "answer":
      return `Brilliant! You built the whole graph yourself. The answer is: ${p.answer}.`;
  }
}
