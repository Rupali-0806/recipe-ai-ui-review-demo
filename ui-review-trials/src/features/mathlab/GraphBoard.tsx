// The MathLab computational graph for one word problem, drawn vertically:
// each step is a small tree — its input boxes join into the operation, which
// flows down into the result — and the steps flow down into the answer.
//
// Rai teaches it the way a teacher would, and never solves it:
//   1. "Let's understand the question" (QuestionWalkthrough): Rai narrates the
//      story, what we know, what we need to find, the plan — and, once per
//      device, how a computational graph works — moving on by itself, then
//      starts the building.
//   2. Guided (default) — Rai explains each step and points to one glowing
//      box at a time. A right chip gets praise that names the reasoning; a
//      wrong one climbs the guidance ladder (guide.ts): what the box is for →
//      how to work it out → two chips lit up to choose between. Rai never
//      fills a box or names the chip.
//      On my own — fill any box in any order, then Check; Hint gives the same
//      ladder for the first box that's empty or not right yet.
// Rai's voice runs in the background; every spoken line is also shown as a caption.
// Chips are placed by dragging (pointer events: mouse and touch) or by
// tapping a chip (and, on my own, then a box). Chips and boxes are buttons,
// so the keyboard path is the tap path.
import {
  ArrowDown, BookOpen, Check, CornerDownRight, Lightbulb, Network, RotateCcw, Sparkles, Volume2, X,
} from "lucide-react";
import {
  useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode,
} from "react";
import { GuideCard } from "@/features/ai-guide/RaiGuide";
import { useNewLook } from "@/theme/UiTheme";
import type { MathLabProblem } from "./types";
import { ML, alpha, shade } from "./palette";
import { useGuideVoice } from "./voice";
import {
  ARITHMETIC, explain, grade, hintLine, isOrdered, narrowPair, norm, parseBox, praise,
  slotOrder, sourceStep as stepSource, type Mark, type SlotId,
} from "./guide";
import { QuestionWalkthrough, type WalkSection } from "./QuestionWalkthrough";
import { AGENT } from "@/features/agent/agent";

const INK = ML.ink;
const ACCENT = ML.blue;
const OK = ML.mintDeep;
const BAD = ML.blushDeep;
const LINE = ML.blueLine;

const OP_WORDS = /^(add|subtract|multiply|divide|compare|sort|order|count|read|write|rename|find|plot|square|substitute|simplify|expand|apply|test|check|group|combine|convert|align|round|halve|double|use|join|split|share|measure|estimate)\b/i;

/** Small deterministic shuffle so chip order never gives the route away but stays stable between visits. */
function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

type Mode = "guided" | "free";

const MODE_KEY = "mathlab:mode";

const BOX_NAME = { in: "top box", op: "operation box", out: "result box", answer: "answer box" } as const;

type Drag = { text: string; from?: SlotId; x: number; y: number; startX: number; startY: number; moved: boolean };

export function GraphBoard({ problem, seed, setOps, solved, onSolved, problemPanel, appVoice = false }: {
  problem: MathLabProblem;
  /** Stable per-problem seed for chip order. */
  seed: string;
  /** Every op used anywhere in this lesson's MathLab, to tell op-like distractors from values. */
  setOps: Set<string>;
  solved: boolean;
  onSolved: () => void;
  /** Kept for compatibility: Rai never shows the solution any more, so it's never called. */
  onRevealed?: () => void;
  /** The problem text and chart, shown beside the graph (with the chip tray under it on wide screens). */
  problemPanel: ReactNode;
  /** Generated topics speak with the app's recorded voice. */
  appVoice?: boolean;
}) {
  const junior = useNewLook();
  const order = useMemo(() => slotOrder(problem), [problem]);
  const full = useMemo(() => Object.fromEntries(order.map((s) => [s.id, s.expect])), [order]);
  const allOk = useMemo(() => Object.fromEntries(order.map((s) => [s.id, "ok" as Mark])), [order]);
  const ex = useMemo(() => explain(problem), [problem]);

  const [mode, setModeState] = useState<Mode>(() => {
    try { return localStorage.getItem(MODE_KEY) === "free" ? "free" : "guided"; } catch { return "guided"; }
  });
  const [placed, setPlaced] = useState<Record<SlotId, string>>(() => (solved ? full : {}));
  const [marks, setMarks] = useState<Record<SlotId, Mark>>(() => (solved ? allOk : {}));
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  /** How far up the hint ladder each box is (misses in guided, Hint presses on my own, "I'm stuck"). */
  const [help, setHelp] = useState<Record<SlotId, number>>({});
  /** Wrong chips already tried per box, so the "two chips" hint never offers one of them. */
  const [tried, setTried] = useState<Record<SlotId, string[]>>({});
  const [flash, setFlash] = useState<{ id: SlotId; text: string } | null>(null);
  /** The two chips lit up by the third hint (the right one and a plausible wrong one). */
  const [pair, setPair] = useState<string[]>([]);
  /** On my own: the box the last hint is about. */
  const [hintBox, setHintBox] = useState<SlotId | null>(null);
  /** The walkthrough, or null while building. */
  const [intro, setIntro] = useState<WalkSection | null>(solved ? null : "story");
  const [introKey, setIntroKey] = useState(0);
  const praiseN = useRef(0);
  const dragRef = useRef<Drag | null>(null);
  const boardRef = useRef<HTMLOListElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const voice = useGuideVoice({ appVoice });

  const building = intro === null;
  const guided = mode === "guided" && !solved;
  const active: SlotId | null = guided ? order.find((s) => marks[s.id] !== "ok")?.id ?? null : null;
  const activeStep = active ? order.find((s) => s.id === active)!.step : -1;
  const gradeNow = useMemo(() => grade(problem, placed), [problem, placed]);
  const isOk = useCallback((id: SlotId) => (guided ? marks[id] === "ok" : gradeNow[id] === "ok"), [guided, marks, gradeNow]);
  /** The box Rai is helping with: the glowing one, or (on my own) the first that isn't right yet. */
  const target: SlotId | null = solved ? null : guided ? active : order.find((s) => gradeNow[s.id] !== "ok")?.id ?? null;

  const sourceStep = useCallback((i: number, k: number) => stepSource(problem, i, k), [problem]);

  // ── Chip tray ────────────────────────────────────────────────────────────
  const tray = useMemo(() => {
    const isOp = (t: string) => ARITHMETIC.includes(t) || setOps.has(t) || OP_WORDS.test(t);
    const values = new Set<string>(), ops = new Set<string>();
    problem.steps.forEach((s) => {
      s.inputs.forEach((v) => values.add(norm(v)));
      values.add(norm(s.output));
      ops.add(norm(s.op));
    });
    if (problem.steps.some((s) => ARITHMETIC.includes(s.op))) ARITHMETIC.forEach((o) => ops.add(o));
    problem.distractors.forEach((d) => (isOp(norm(d)) ? ops : values).add(norm(d)));
    return {
      values: seededShuffle([...values], seed + ":v"),
      ops: seededShuffle([...ops], seed + ":o"),
      answers: seededShuffle([problem.answer, ...problem.answerDistractors].map(norm), seed + ":a"),
    };
  }, [problem, seed, setOps]);

  // ── What the guide says ─────────────────────────────────────────────────
  const boxPrompt = useCallback((id: SlotId) => {
    if (id === "answer") return "Last box! Read the question once more, then choose the answer your graph shows.";
    const [, si, part] = id.match(/^s(\d+)-(in\d+|op|out)$/)!;
    const i = +si;
    if (part === "op") return "Now the operation: choose the sign or rule that does what this step's plan says.";
    if (part === "out") return "Now work out the result of this step, and place it in the bottom box.";
    const k = +part.slice(2);
    const src = sourceStep(i, k);
    if (src >= 0) return `Bring down your result from step ${src + 1}.`;
    if (problem.steps[i].inputs.length === 1) return "Place the value this step uses. You'll find it in the question.";
    return k === 0 ? "Start by placing the first value this step uses." : "Now place the next value.";
  }, [problem, sourceStep]);

  const announce = useCallback((id: SlotId | null, opts: { intro?: boolean; praise?: string } = {}) => {
    if (!id) return;
    const lines: string[] = [];
    if (opts.praise) lines.push(opts.praise);
    if (opts.intro) lines.push("Let's build the graph step by step, from the top.");
    const m = id.match(/^s(\d+)-in0$/);
    if (m || opts.intro) {
      const i = m ? +m[1] : 0;
      lines.push(`Step ${i + 1}.`, ex.plan[i].live);
    }
    lines.push(boxPrompt(id));
    voice.say(lines);
  }, [ex, boxPrompt, voice]);

  /** Values a box would accept now: for an any-order step, any input not already used by a correct sibling. */
  const owedFor = useCallback((id: SlotId): string[] => {
    const m = id.match(/^s(\d+)-in(\d+)$/);
    if (!m) return [order.find((s) => s.id === id)!.expect];
    const i = +m[1], k = +m[2], step = problem.steps[i];
    if (isOrdered(step.op, step.ordered)) return [step.inputs[k]];
    const owed = step.inputs.map(norm);
    step.inputs.forEach((_, j) => {
      if (j === k) return;
      const v = isOk(`s${i}-in${j}`) ? placed[`s${i}-in${j}`] : null;
      if (v) { const at = owed.indexOf(norm(v)); if (at >= 0) owed.splice(at, 1); }
    });
    return owed;
  }, [order, problem, isOk, placed]);

  /** The hint ladder line for a box at a level; the third level also lights up two chips. */
  const ladder = useCallback((id: SlotId, level: number, triedNow: string[] = tried[id] ?? []) => {
    const box = parseBox(problem, id);
    const owed = owedFor(id);
    if (level >= 3) {
      const two = narrowPair(problem, ex, box, owed, triedNow, tray);
      if (two) { setPair(seededShuffle(two, seed + id)); return hintLine(problem, ex, box, 3, owed); }
      return hintLine(problem, ex, box, 2, owed);
    }
    setPair([]);
    return hintLine(problem, ex, box, level, owed);
  }, [problem, ex, owedFor, tray, tried, seed]);

  const startBuilding = () => {
    setIntro(null);
    if (solved) voice.stop();
    else if (guided) announce(active, { intro: !Object.keys(placed).length });
    else voice.say(["Fill the boxes in any order, then press Check. Press Hint if you get stuck — I'll guide you, not tell you."]);
  };

  const openIntro = (at: WalkSection) => {
    voice.stop();
    setIntroKey((k) => k + 1);
    setIntro(at);
  };

  useEffect(() => () => voice.stop(), [voice.stop]); // silence when leaving

  // Keep the glowing box (or the walkthrough) in view.
  useEffect(() => {
    if (!building) {
      if (!guided || !active) return;
      // Into the top third, clear of the chip tray that sits at the bottom on phones.
      const el = boardRef.current?.querySelector<HTMLElement>(`[data-slot="${active}"]`);
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3, behavior: "smooth" });
    }
  }, [active, guided, building]);
  useEffect(() => {
    if (intro && introKey > 0 && sectionRef.current) {
      const top = sectionRef.current.getBoundingClientRect().top + window.scrollY - 16;
      if (top < window.scrollY) window.scrollTo({ top, behavior: "smooth" });
    }
  }, [intro, introKey]);

  // ── Guided placement: one box at a time, checked as it lands ─────────────
  const guidedPlace = (text: string) => {
    if (!active) return;
    const accept = owedFor(active).map(norm);
    if (accept.includes(norm(text))) {
      const nextPlaced = { ...placed, [active]: text };
      const nextMarks = { ...marks, [active]: "ok" as Mark };
      setPlaced(nextPlaced);
      setMarks(nextMarks);
      setPair([]);
      setSelected(null);
      const box = parseBox(problem, active);
      const inputsDone = box.kind === "in" && problem.steps[box.step].inputs.every((_, k) => nextMarks[`s${box.step}-in${k}`] === "ok");
      const line = praise(problem, ex, box, text, praiseN.current++, inputsDone);
      const next = order.find((s) => nextMarks[s.id] !== "ok")?.id ?? null;
      if (!next) {
        voice.say([line]);
        onSolved();
        return;
      }
      announce(next, { praise: line });
      return;
    }
    // A miss: show it briefly in red, return it to the tray, climb the ladder.
    const n = (help[active] ?? 0) + 1;
    const triedNow = [...(tried[active] ?? []), norm(text)];
    setHelp({ ...help, [active]: n });
    setTried({ ...tried, [active]: triedNow });
    setFlash({ id: active, text });
    const id = active;
    setTimeout(() => setFlash((f) => (f?.id === id ? null : f)), 900);
    setSelected(null);
    voice.say([n >= 3 ? "Not quite — let's narrow it down." : n === 2 ? "Not quite yet." : "Not quite.", ladder(active, n, triedNow).replace(/^Let's narrow it down: /, "")]);
  };

  // ── Free placement ───────────────────────────────────────────────────────
  const freePlace = useCallback((slot: SlotId, text: string | null, from?: SlotId) => {
    setPlaced((prev) => {
      const next = { ...prev };
      if (from && from !== slot) delete next[from];
      if (text === null) delete next[slot]; else next[slot] = text;
      return next;
    });
    setMarks((prev) => {
      const next = { ...prev };
      delete next[slot];
      if (from) delete next[from];
      return next;
    });
    setMessage(null);
    setPair([]);
    setHintBox(null);
  }, []);

  const dropOn = useCallback((slot: SlotId | null, text: string, from?: SlotId) => {
    if (solved || !building) return;
    if (mode === "guided") {
      if (slot && slot === active) guidedPlace(text);
      else if (slot) voice.say(["Fill the glowing box first."]);
      return;
    }
    if (slot) freePlace(slot, text, from);
    else if (from) freePlace(from, null); // dragged out of a box: back to the tray
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved, building, mode, active, placed, marks, help, tried, freePlace]);

  const onChipTap = (text: string) => {
    if (solved || !building) return;
    if (guided) { guidedPlace(text); return; }
    setSelected((s) => (s === text ? null : text));
  };

  const onSlotClick = (slot: SlotId) => {
    if (solved || guided) return;
    if (selected) { freePlace(slot, selected); setSelected(null); return; }
    if (placed[slot]) freePlace(slot, null);
  };

  // Pointer drag: a press that moves more than a few pixels becomes a drag;
  // one that doesn't is a tap, handled by the button's own click.
  const startDrag = (e: ReactPointerEvent, text: string, from?: SlotId) => {
    if (solved || e.button !== 0 || (guided && from)) return;
    dragRef.current = { text, from, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false };
  };

  const dropRef = useRef(dropOn);
  dropRef.current = dropOn;
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const moved = d.moved || Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6;
      const next = { ...d, x: e.clientX, y: e.clientY, moved };
      dragRef.current = next;
      if (moved) { e.preventDefault(); setDrag(next); }
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      dragRef.current = null;
      if (!d || !d.moved) return;
      setDrag(null);
      const target = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-slot]");
      dropRef.current(target?.dataset.slot ?? null, d.text, d.from);
      // Swallow the click that follows a drag so it doesn't also act as a tap.
      const swallow = (ev: MouseEvent) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  // ── Mode + free-mode actions ─────────────────────────────────────────────
  const setMode = (m: Mode) => {
    try { localStorage.setItem(MODE_KEY, m); } catch { /* per-device preference only */ }
    voice.stop();
    setModeState(m);
    setMessage(null); setSelected(null); setPair([]); setHintBox(null);
    if (!solved) {
      // Guided keeps only boxes that are right; free keeps everything placed.
      if (m === "guided") {
        const g = grade(problem, placed);
        const keep = Object.fromEntries(Object.entries(placed).filter(([id]) => g[id] === "ok"));
        const keepMarks = Object.fromEntries(Object.keys(keep).map((id) => [id, "ok" as Mark]));
        setPlaced(keep);
        setMarks(keepMarks);
        if (building) announce(order.find((s) => keepMarks[s.id] !== "ok")?.id ?? null, { intro: true });
      } else setMarks({});
    }
  };

  const empty = order.filter((s) => !placed[s.id]).length;

  const check = () => {
    const m = Object.fromEntries(Object.entries(gradeNow).filter(([id]) => placed[id])) as Record<SlotId, Mark>;
    setMarks(m);
    setPair([]); setHintBox(null);
    const wrong = Object.values(m).filter((v) => v === "bad").length;
    if (wrong === 0 && empty === 0) {
      setMessage(null);
      voice.say([`Brilliant! You built the whole graph yourself. The answer is: ${problem.answer}.`]);
      onSolved();
      return;
    }
    const parts = [
      wrong > 0 && `${wrong} box${wrong === 1 ? " needs" : "es need"} another look`,
      empty > 0 && `${empty} box${empty === 1 ? " is" : "es are"} still empty`,
    ].filter(Boolean).join(" and ");
    setMessage(`${parts[0].toUpperCase()}${parts.slice(1)}. Follow the arrows from the given values — press Hint if you're stuck.`);
  };

  /** On my own: the next rung of the ladder for the first box that isn't right yet. Never fills anything. */
  const hint = () => {
    if (!target) return;
    const box = parseBox(problem, target);
    const n = (help[target] ?? 0) + 1;
    setHelp({ ...help, [target]: n });
    setHintBox(target);
    const where = box.kind === "answer" ? "The answer box" : `Step ${box.step + 1}, the ${BOX_NAME[box.kind]}`;
    const state = placed[target] ? " needs another look" : " is next";
    const line = `${where}${state}. ${ladder(target, n)}`;
    setMessage(line);
    voice.say([line]);
    const el = boardRef.current?.querySelector<HTMLElement>(`[data-slot="${target}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const reset = () => {
    setPlaced({}); setMarks({}); setMessage(null); setSelected(null); setHelp({}); setTried({}); setPair([]); setHintBox(null);
    if (guided && building) announce(order[0].id, { intro: true });
  };

  const targetBox = target ? parseBox(problem, target) : null;

  // ── Rendering ────────────────────────────────────────────────────────────
  const slot = (id: SlotId, kind: "value" | "op" | "out" | "answer", edgeFrom = -1) => {
    const isFlash = flash?.id === id;
    const v = isFlash ? flash.text : placed[id];
    const mark = isFlash ? "bad" : marks[id];
    const isActive = active === id && building;
    const isHint = hintBox === id && !guided;
    const border = mark === "ok" ? OK : mark === "bad" ? BAD : isActive ? ACCENT : isHint ? ML.peachDeep : v ? ML.border : LINE;
    const bg = mark === "ok" ? ML.mint : mark === "bad" ? ML.blush : isActive ? ML.blueSoft : isHint ? ML.peach : v ? (kind === "op" ? ML.lavender : ML.surfaceSolid) : ML.slotEmpty;
    const label = kind === "op" ? "Operation" : kind === "answer" ? "Answer" : kind === "out" ? "Result" : "Input";
    return (
      <div className="flex flex-col items-center gap-0.5">
        {edgeFrom >= 0 && (
          <span className="text-cap font-bold inline-flex items-center gap-0.5 whitespace-nowrap" style={{ color: ACCENT }}>
            <CornerDownRight className="w-3 h-3" /> from step {edgeFrom + 1}
          </span>
        )}
        <button type="button" data-slot={id}
          onClick={() => onSlotClick(id)}
          onPointerDown={(e) => v && !isFlash && startDrag(e, v, id)}
          aria-label={`${label} box${v ? `: ${v}` : ", empty"}${mark === "ok" ? ", correct" : mark === "bad" ? ", not right" : ""}${isActive ? ", fill this one now" : ""}${isHint ? ", the hint is about this box" : ""}`}
          className={`${kind === "op" ? "rounded-full" : junior ? "rounded-2xl" : "rounded-xl"} ${kind === "answer" ? (junior ? "min-h-[58px] min-w-[240px] text-base" : "min-h-[50px] min-w-[200px] text-sm") : (junior ? "min-h-[52px] min-w-[84px] text-copy" : "min-h-[42px] min-w-[68px] text-sm")} px-3 border-2 font-bold transition-all flex items-center justify-center gap-1 touch-none select-none ${v || isActive || isHint ? "" : "border-dashed"} ${isFlash ? "animate-[mlshake_0.35s]" : ""} ${mark === "ok" ? "ml-pop" : ""}`}
          style={{
            borderColor: border, background: bg, color: INK, maxWidth: kind === "answer" ? 440 : 260,
            boxShadow: isActive ? `0 0 0 5px ${alpha(ACCENT, 20)}, 0 10px 22px -14px ${ACCENT}`
              : isHint ? `0 0 0 5px ${ML.peach}`
              : mark === "ok" ? `0 10px 20px -14px ${alpha(OK, 70)}`
              : v ? `0 8px 16px -12px ${shade(0.45)}` : undefined,
          }}>
          {v ?? <span className="opacity-40 font-semibold">{kind === "op" ? "op" : "?"}</span>}
          {mark === "ok" && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: OK }} />}
          {mark === "bad" && <X className="w-3.5 h-3.5 shrink-0" style={{ color: BAD }} />}
        </button>
      </div>
    );
  };

  // Connector lines; once a step is solved its lines turn into a flowing gradient (.ml-flow in index.css).
  const stem = (h = 14, done = false) => <div className={done ? "ml-flow" : undefined} style={{ width: done ? 3 : 2, height: h, background: done ? undefined : LINE, borderRadius: 2 }} />;

  const graph = (
    <ol ref={boardRef} className="flex flex-col items-center">
      {problem.steps.map((s, i) => {
        const dim = guided && building && i > activeStep;
        const current = guided && building && i === activeStep;
        const n = s.inputs.length;
        const done = marks[`s${i}-out`] === "ok";
        return (
          <li key={i} className="w-full flex flex-col items-center">
            <div className="w-full rounded-3xl border px-3 pt-3 pb-4 flex flex-col items-center transition-all"
              style={{
                background: current ? ML.panelStrong : ML.panel,
                borderColor: current ? ML.blueLine : done ? alpha(OK, 30) : ML.border,
                boxShadow: current ? `0 0 0 4px ${alpha(ACCENT, 10)}, 0 18px 40px -24px ${alpha(ACCENT, 80)}`
                  : done ? `0 0 0 3px ${alpha(OK, 8)}, 0 14px 30px -24px ${alpha(OK, 60)}` : `0 14px 30px -26px ${shade(0.5)}`,
                opacity: dim ? 0.45 : 1,
              }}>
              <span className="self-start inline-flex items-center gap-2 text-cap font-extrabold uppercase tracking-wider mb-1" style={{ color: ML.lavenderDeep }}>
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-cap text-[rgb(var(--brand-on))]" style={{ background: ML.gradientViolet }}>{i + 1}</span>
                Step {i + 1}
              </span>
              {/* Inputs, joined by a bracket into the operation below */}
              <div className="flex flex-wrap justify-center">
                {s.inputs.map((_, k) => (
                  <div key={k} className="relative flex flex-col items-center px-3">
                    {slot(`s${i}-in${k}`, "value", sourceStep(i, k))}
                    {stem(14, done)}
                    {n > 1 && (
                      <div className={`absolute bottom-0 ${done ? "ml-flow-x" : ""}`} style={{ height: done ? 3 : 2, background: done ? undefined : LINE, left: k === 0 ? "50%" : 0, right: k === n - 1 ? "50%" : 0 }} />
                    )}
                  </div>
                ))}
              </div>
              {stem(14, done)}
              {slot(`s${i}-op`, "op")}
              {stem(8, done)}
              <ArrowDown className="w-4 h-4 -my-1" style={{ color: done ? ACCENT : LINE }} />
              {stem(4, done)}
              {slot(`s${i}-out`, "out")}
            </div>
            <ArrowDown className="w-5 h-5 my-1" style={{ color: LINE }} />
          </li>
        );
      })}
      <li className="w-full rounded-3xl p-[2px]"
        style={{ background: ML.gradientViolet, opacity: guided && building && activeStep < problem.steps.length ? 0.45 : 1 }}>
        <div className="rounded-[22px] px-3 py-3.5 flex flex-col items-center gap-1.5" style={{ background: ML.surfaceSolid }}>
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider" style={{ color: ML.lavenderDeep }}>
          <Sparkles className="w-3.5 h-3.5" /> Answer
        </span>
        {slot("answer", "answer")}
        </div>
      </li>
    </ol>
  );

  const chip = (text: string, kind: "value" | "op" | "answer") => {
    const nudge = pair.includes(text);
    return (
      <button key={kind + text} type="button"
        onClick={() => onChipTap(text)}
        onPointerDown={(e) => startDrag(e, text)}
        aria-pressed={selected === text}
        aria-label={nudge ? `${text} (one of the two lit-up chips)` : undefined}
        disabled={solved}
        className={`${kind === "op" ? "rounded-full" : "rounded-xl"} ${junior ? "px-4 py-2.5 text-copy" : "px-3.5 py-2 text-sm"} font-bold border transition-all hover:-translate-y-0.5 active:translate-y-[2px] touch-none select-none cursor-grab active:cursor-grabbing disabled:cursor-default disabled:hover:translate-y-0 text-left`}
        style={{
          color: INK,
          background: nudge ? ML.peach : selected === text ? ML.blueSoft
            : kind === "op" ? ML.chipOp : ML.chipValue,
          borderColor: nudge ? ML.peachDeep : selected === text ? ACCENT : alpha(ML.lavenderDeep, 22),
          // A raised edge underneath, so chips feel like tiles you can pick up.
          boxShadow: nudge ? `0 0 0 4px ${ML.peach}, 0 3px 0 ${alpha(ML.peachDeep, 35)}`
            : selected === text ? `0 0 0 3px ${alpha(ACCENT, 20)}, 0 3px 0 ${alpha(ACCENT, 40)}`
            : `0 3px 0 ${alpha(ML.lavenderDeep, 24)}, 0 10px 16px -12px ${shade(0.45)}`,
          maxWidth: kind === "answer" ? 440 : 260,
        }}>
        {text}
      </button>
    );
  };

  const trayBox = (extra = "") => !solved && building && (
    <div className={`rounded-3xl border p-4 ${extra}`}
      style={{ background: ML.panelStrong, borderColor: ML.border, backdropFilter: "blur(14px)", boxShadow: `0 18px 40px -26px ${shade(0.45)}` }}>
      {junior && <p className="mb-1 font-kid text-lg font-semibold" style={{ color: INK }}>Your pieces</p>}
      <p className={`${junior ? "mb-3 text-sm font-medium normal-case tracking-normal" : "mb-2 text-cap font-bold uppercase tracking-wider"}`} style={{ color: ML.inkSoft }}>
        {guided ? "Tap or drag a chip into the glowing box" : "Drag into the boxes — or tap a chip, then a box. Tap a filled box to empty it."}
      </p>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">{tray.values.map((t) => chip(t, "value"))}</div>
        <div className="flex flex-wrap gap-2">{tray.ops.map((t) => chip(t, "op"))}</div>
        <div className="flex flex-wrap gap-2">{tray.answers.map((t) => chip(t, "answer"))}</div>
      </div>
    </div>
  );

  const pill = "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold border";
  const pillStyle = { borderColor: ML.border, color: INK, background: ML.surfaceSolid };
  const subtitle = solved ? "Solved — well done!"
    : guided && targetBox ? (targetBox.kind === "answer" ? "Last box: the answer" : `Step ${targetBox.step + 1} of ${problem.steps.length} · the ${BOX_NAME[targetBox.kind]}`)
      : "On my own — press Hint any time";

  const guideCard = (
    <GuideCard className="mb-4" subtitle={subtitle} speaking={voice.speaking} voice={voice}>
      <div className="flex items-center gap-2 flex-wrap">
        <div className="inline-flex rounded-full p-0.5 border" role="radiogroup" aria-label="How to solve"
          style={{ background: ML.surfaceSolid, borderColor: ML.border }}>
          {(["guided", "free"] as Mode[]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => mode !== m && setMode(m)}
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{ background: mode === m ? ML.gradient : "transparent", color: mode === m ? "#fff" : INK }}>
              {m === "guided" ? `Guided by ${AGENT.name}` : "On my own"}
            </button>
          ))}
        </div>
        {!solved && (
          <button type="button" className={pill} style={pillStyle}
            onClick={() => (guided ? announce(active) : voice.say([problem.text]))}>
            <RotateCcw className="w-3.5 h-3.5" /> {guided ? "Repeat" : "Read aloud"}
          </button>
        )}
        <button type="button" className={pill} style={pillStyle} onClick={() => openIntro("story")}>
          <BookOpen className="w-3.5 h-3.5" /> The question
        </button>
        <button type="button" className={pill} style={pillStyle} onClick={() => openIntro("graph")}>
          <Network className="w-3.5 h-3.5" /> What's a graph?
        </button>
      </div>

      {voice.caption && (
        <p className="mt-3 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm font-semibold leading-relaxed" style={{ background: ML.blueSoft, color: INK }} aria-live="polite">
          {voice.caption}
        </p>
      )}

    </GuideCard>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" onClickCapture={voice.unlock}>
      <style>{"@keyframes mlshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}"}</style>
      {/* Problem + (wide screens) the chip tray, kept in view while the graph scrolls */}
      <aside className="lg:sticky lg:top-4 self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto overscroll-contain flex flex-col gap-4">
        {problemPanel}
        <div className="hidden lg:block">{trayBox()}</div>
      </aside>

      <section ref={sectionRef} aria-label="Computational graph" className="min-w-0">
        {voice.blocked && voice.enabled && (
          <button type="button" onClick={voice.unblock}
            className="mb-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold text-white animate-pulse"
            style={{ background: ML.gradient }}>
            <Volume2 className="w-4 h-4" /> Tap to hear {AGENT.name}
          </button>
        )}
        {intro ? (
          <QuestionWalkthrough key={introKey} problem={problem} ex={ex} say={voice.say} stop={voice.stop} startAt={intro}
            doneLabel={solved || Object.keys(placed).length ? "Back to the graph" : "Start building"}
            onDone={startBuilding} />
        ) : (
          <>
            {guideCard}
            {graph}

            <div className="flex flex-wrap items-center gap-2 mt-4">
              {solved ? (
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold" style={{ background: ML.mint, color: OK }}>
                  <Check className="w-4 h-4" /> Solved
                </span>
              ) : mode === "free" ? (
                <>
                  {junior ? (
                    <>
                      <button type="button" onClick={check} className="k-btn"><Check className="h-5 w-5" strokeWidth={3} /> Check</button>
                      <button type="button" onClick={hint} disabled={!target} className="k-btn k-btn-ghost"><Lightbulb className="h-5 w-5 text-k-sun-lip" /> Hint</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={check}
                        className="rounded-full px-6 py-2.5 text-sm font-extrabold text-[rgb(var(--brand-on))] transition-transform hover:-translate-y-0.5" style={{ background: ML.gradient, boxShadow: `0 12px 24px -14px ${alpha(ACCENT, 95)}` }}>
                        Check
                      </button>
                      <button type="button" onClick={hint} disabled={!target}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold border disabled:opacity-40" style={{ borderColor: ML.border, color: INK, background: ML.surfaceSolid }}>
                        <Lightbulb className="w-4 h-4" /> Hint
                      </button>
                    </>
                  )}
                  <button type="button" onClick={reset}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold" style={{ color: ML.inkSoft }}>
                    <RotateCcw className="w-4 h-4" /> Clear
                  </button>
                </>
              ) : (
                <button type="button" onClick={reset}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold" style={{ color: ML.inkSoft }}>
                  <RotateCcw className="w-4 h-4" /> Start this problem again
                </button>
              )}
              {message && (
                <p className="text-sm font-semibold w-full rounded-2xl px-3.5 py-2.5" style={{ color: INK, background: ML.panel }} aria-live="polite">{message}</p>
              )}
            </div>

            {/* Narrow screens: the tray sticks to the bottom so chips stay in reach */}
            <div className="ml-sticky-tray lg:hidden sticky bottom-2 mt-4 z-20 max-h-[34vh] overflow-y-auto overscroll-contain">{trayBox()}</div>
          </>
        )}
      </section>

      {drag && (
        <div className="fixed z-50 pointer-events-none rounded-xl px-3 py-2 text-sm font-bold border shadow-xl"
          style={{ left: drag.x, top: drag.y, transform: "translate(-50%, -60%) rotate(-3deg)", background: ML.surfaceSolid, borderColor: ACCENT, color: INK, boxShadow: `0 18px 30px -12px ${alpha(ACCENT, 60)}` }}>
          {drag.text}
        </div>
      )}
    </div>
  );
}
