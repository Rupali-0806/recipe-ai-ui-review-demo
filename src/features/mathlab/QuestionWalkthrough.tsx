// "Let's understand the question" — what a teacher does before anyone starts
// calculating: read the story, list what we know, say what we need to find,
// and agree a plan. Then (once per device) how a computational graph works.
// Rai narrates each card and moves on by itself, like a teacher talking the
// class through it; the student can pause, go back or skip ahead. Built from
// guide.ts's explain(), so it never states a result or the answer.
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, CornerDownRight, Map as MapIcon, Network, Pause, Play, Search, Sparkles } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { RaiAvatar, guideGlass } from "@/features/ai-guide/RaiGuide";
import type { MathLabProblem } from "./types";
import type { Explanation } from "./guide";
import { ML } from "./palette";
import { AGENT } from "@/features/agent/agent";

const INK = ML.ink;
const GRAPH_SEEN_KEY = "mathlab:graphExplained";

export type WalkSection = "story" | "know" | "find" | "plan" | "graph";

function graphSeen() {
  try { return localStorage.getItem(GRAPH_SEEN_KEY) === "1"; } catch { return false; }
}
function markGraphSeen() {
  try { localStorage.setItem(GRAPH_SEEN_KEY, "1"); } catch { /* per-device only */ }
}

/** Numbers (and fractions, decimals, %, °) as small bold chips inside a sentence. */
export function WithNumbers({ text }: { text: string }) {
  const parts = text.split(/(\d+(?:[.,/]\d+)*\s?(?:%|°)?)/g);
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1
        ? <b key={i} className="inline-block rounded-md px-1.5 mx-0.5 font-extrabold leading-snug" style={{ background: ML.blueSoft, color: ML.blueDeep }}>{p.trim()}</b>
        : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}

const ValueChip = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center rounded-xl border px-2.5 py-1 text-sm font-extrabold shrink-0 max-w-full break-words"
    style={{ background: ML.surfaceSolid, borderColor: ML.blueLine, color: INK }}>{children}</span>
);

const RefChip = ({ step }: { step: number }) => (
  <span className="inline-flex items-center gap-0.5 rounded-md px-1.5 mx-0.5 text-[12px] font-extrabold align-baseline"
    style={{ background: ML.lavender, color: ML.lavenderDeep }}>
    <CornerDownRight className="w-3 h-3" /> result of step {step + 1}
  </span>
);

export function QuestionWalkthrough({ problem, ex, say, stop, startAt = "story", doneLabel, onDone }: {
  problem: MathLabProblem;
  ex: Explanation;
  /** Speaks lines (and shows them as the caption); `onEnd` fires once they're done. */
  say: (lines: string[], opts?: { onEnd?: () => void }) => void;
  /** Stops Rai mid-line (Pause). */
  stop: () => void;
  startAt?: WalkSection;
  doneLabel: string;
  onDone: () => void;
}) {
  // The graph explainer is shown once per device (or when asked for).
  const [sections] = useState<WalkSection[]>(() => {
    const base: WalkSection[] = ["story", "know", "find", "plan"];
    return startAt === "graph" || !graphSeen() ? [...base, "graph"] : base;
  });
  const [at, setAt] = useState(() => Math.max(0, sections.indexOf(startAt)));
  const section = sections[at];
  const headRef = useRef<HTMLHeadingElement>(null);

  const knowLine = ex.knowns.map((k) => k.value);
  const lines: Record<WalkSection, string[]> = {
    story: ["Let's understand the question first, before we work anything out.", "Here's what's happening.", ...ex.story],
    know: [
      `Here is what we know. The question gives us ${knowLine.length === 1 ? "one value" : `${knowLine.length} values`}.`,
      "Each one comes with the words it belongs to. These are where our graph starts.",
    ],
    find: ["Here is what we need to find.", ...ex.questions, "We'll build the answer together, one box at a time."],
    plan: [
      `Here's our plan, in ${ex.plan.length} step${ex.plan.length === 1 ? "" : "s"}.`,
      ...ex.plan.map((l) => `Step ${l.step + 1}: ${l.spoken}`),
    ],
    graph: [
      "Here's how a computational graph works.",
      "The boxes on top are what we know. The middle box is the operation — what we do with them. The box below is the result.",
      "The arrows mean “feeds into”. A result can feed into the next step, and the last box is the answer.",
    ],
  };

  useEffect(() => {
    if (section === "graph") markGraphSeen();
  }, [section]);

  // Rai narrates the card, pauses a moment, then moves on — and after the
  // last card starts the building. Pause stops both the voice and the moving on.
  const [playing, setPlaying] = useState(true);
  const advance = useRef<number | null>(null);
  const clearAdvance = () => { if (advance.current) { window.clearTimeout(advance.current); advance.current = null; } };
  useEffect(() => {
    clearAdvance();
    headRef.current?.focus({ preventScroll: true });
    if (!playing) return;
    say(lines[section], {
      onEnd: () => {
        advance.current = window.setTimeout(() => {
          if (at < sections.length - 1) setAt(at + 1); else onDone();
        }, 1100);
      },
    });
    return clearAdvance;
    // lines/onDone are rebuilt every render; the card and play state are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, playing]);
  const togglePlay = () => {
    if (playing) { clearAdvance(); stop(); }
    setPlaying((p) => !p);
  };

  const last = at === sections.length - 1;
  const meta: Record<WalkSection, { title: string; icon: ReactNode }> = {
    story: { title: "What's happening", icon: <BookOpen className="w-4 h-4" /> },
    know: { title: "What we know", icon: <Sparkles className="w-4 h-4" /> },
    find: { title: "What we need to find", icon: <Search className="w-4 h-4" /> },
    plan: { title: "Our plan", icon: <MapIcon className="w-4 h-4" /> },
    graph: { title: "How a computational graph works", icon: <Network className="w-4 h-4" /> },
  };

  return (
    <section className="rounded-3xl border p-4 sm:p-5" style={guideGlass} aria-label="Understand the question">
      <div className="flex items-center gap-3">
        <RaiAvatar />
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-extrabold leading-tight" style={{ color: INK }}>Let's understand the question</p>
          <p className="text-xs font-semibold" style={{ color: ML.inkSoft }}>{playing ? `${AGENT.name} is explaining` : "Paused"} · {at + 1} of {sections.length}</p>
        </div>
        <button type="button" onClick={togglePlay} aria-label={playing ? `Pause ${AGENT.name}` : `Play ${AGENT.name}`} aria-pressed={!playing}
          className="rounded-full p-2 border transition-colors hover:bg-white" style={{ background: "rgba(255,255,255,0.7)", borderColor: ML.blueLine, color: ML.lavenderDeep }}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>

      {/* Progress: one dot per card, tappable */}
      <div className="flex gap-1.5 mt-3" role="tablist" aria-label="Cards">
        {sections.map((s, i) => (
          <button key={s} type="button" role="tab" aria-selected={i === at} aria-label={meta[s].title} onClick={() => setAt(i)}
            className="h-1.5 flex-1 rounded-full transition-all" style={{ background: i <= at ? ML.gradient : "rgba(31,36,64,0.1)" }} />
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={section} className="mt-4" aria-live="polite"
          initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.2 }}>
          <h3 ref={headRef} tabIndex={-1} className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider outline-none mb-3" style={{ color: ML.lavenderDeep }}>
            <span className="w-7 h-7 rounded-full flex items-center justify-center text-white" style={{ background: ML.gradientViolet }}>{meta[section].icon}</span>
            {meta[section].title}
          </h3>

          {section === "story" && (
            <ol className="flex flex-col gap-2">
              {ex.story.map((s, i) => (
                <li key={i} className="flex gap-2.5 rounded-2xl px-3 py-2.5 text-[15px] leading-relaxed font-semibold" style={{ background: "rgba(255,255,255,0.8)", color: INK }}>
                  <span className="shrink-0 w-6 h-6 mt-0.5 rounded-full flex items-center justify-center text-xs font-extrabold" style={{ background: ML.lavender, color: ML.lavenderDeep }}>{i + 1}</span>
                  <span className="min-w-0"><WithNumbers text={s} /></span>
                </li>
              ))}
              {problem.chart && (
                <li className="text-xs font-semibold px-1" style={{ color: ML.inkSoft }}>The chart beside the question shows the data too.</li>
              )}
            </ol>
          )}

          {section === "know" && (
            <ul className="flex flex-col gap-2">
              {ex.knowns.map((k) => (
                <li key={k.value} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.8)" }}>
                  <ValueChip>{k.value}</ValueChip>
                  {k.where !== "none" && (k.before || k.after) ? (
                    <span className="min-w-0 flex-1 basis-40 text-sm leading-snug" style={{ color: ML.inkSoft }}>
                      <span className="font-bold" style={{ color: ML.lavenderDeep }}>
                        {k.where === "question" ? "In the question: " : k.where === "chart" ? "On the chart: " : "A fact we use: "}
                      </span>
                      “{k.before.replace(/^the (chart|graph|grid|table|pie chart|pictograph):\s*/, "")} <b style={{ color: INK }}>{k.value}</b> {k.after}”
                    </span>
                  ) : (
                    <span className="text-sm" style={{ color: ML.inkSoft }}>from the question</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {section === "find" && (
            <div className="flex flex-col gap-2">
              {ex.questions.map((q, i) => (
                <p key={i} className="rounded-2xl border-2 px-3.5 py-3 text-[15px] leading-relaxed font-bold" style={{ borderColor: ML.peachDeep, background: ML.peach, color: INK }}>
                  <WithNumbers text={q} />
                </p>
              ))}
              <p className="text-sm font-semibold" style={{ color: ML.inkSoft }}>That's our job. We'll build the answer together, one box at a time.</p>
            </div>
          )}

          {section === "plan" && (
            <ol className="flex flex-col gap-2">
              {ex.plan.map((l) => (
                <li key={l.step} className="flex gap-2.5 rounded-2xl px-3 py-2.5 text-sm leading-relaxed font-semibold" style={{ background: "rgba(255,255,255,0.8)", color: INK }}>
                  <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white" style={{ background: ML.gradientViolet }}>{l.step + 1}</span>
                  <span className="min-w-0">
                    {l.parts.map((p, i) => ("ref" in p ? <RefChip key={i} step={p.ref} /> : <Fragment key={i}>{p.text}</Fragment>))}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {section === "graph" && <GraphExplainer />}
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center gap-2 mt-5">
        <button type="button" onClick={() => setAt((i) => i - 1)} disabled={at === 0}
          className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-bold border disabled:opacity-40"
          style={{ background: ML.surfaceSolid, borderColor: ML.border, color: INK }}>
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex-1" />
        {!last && (
          <button type="button" onClick={onDone} aria-label="Skip to the graph" className="text-xs font-bold underline underline-offset-4 px-1" style={{ color: ML.inkSoft }}>
            Skip
          </button>
        )}
        <button type="button" onClick={() => (last ? onDone() : setAt((i) => i + 1))}
          className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold text-white transition-transform hover:-translate-y-0.5"
          style={{ background: ML.gradient, boxShadow: "0 12px 24px -14px rgba(91,110,232,0.95)" }}>
          {last ? <><Play className="w-4 h-4" /> {doneLabel}</> : <>Next <ArrowRight className="w-4 h-4" /></>}
        </button>
      </div>
    </section>
  );
}

/** A tiny made-up graph (2 and 3, added) with a label for each part. */
function GraphExplainer() {
  const box = (t: string, kind: "value" | "op" | "out" | "answer") => (
    <span className={`${kind === "op" ? "rounded-full" : "rounded-xl"} border-2 px-3 py-1.5 text-sm font-extrabold inline-flex items-center justify-center`}
      style={{
        minWidth: kind === "answer" ? 110 : 44,
        borderColor: kind === "op" ? ML.lavenderDeep : kind === "answer" ? ML.lavenderDeep : ML.blueLine,
        background: kind === "op" ? ML.lavender : kind === "out" ? ML.blueSoft : ML.surfaceSolid, color: INK,
      }}>{t}</span>
  );
  const stem = <span className="block mx-auto" style={{ width: 2, height: 12, background: ML.blueLine }} />;
  const label = (t: string, sub: string) => (
    <span className="text-sm leading-tight" style={{ color: INK }}>
      <b className="font-extrabold">{t}</b><br /><span className="text-xs font-semibold" style={{ color: ML.inkSoft }}>{sub}</span>
    </span>
  );
  const rows: [ReactNode, ReactNode][] = [
    [<span className="flex justify-center">
      {["2", "3"].map((t, k) => (
        <span key={t} className="relative flex flex-col items-center px-1.5">
          {box(t, "value")}
          <span style={{ width: 2, height: 10, background: ML.blueLine }} />
          <span className="absolute bottom-0" style={{ height: 2, background: ML.blueLine, left: k === 0 ? "50%" : 0, right: k === 1 ? "50%" : 0 }} />
        </span>
      ))}
    </span>, label("What we know", "values from the question")],
    [box("+", "op"), label("The operation", "what we do with them")],
    [box("?", "out"), label("The result", "what you get — you work it out")],
    [box("Answer", "answer"), label("The answer", "the last box answers the question")],
  ];
  return (
    <div className="rounded-2xl p-3 sm:p-4" style={{ background: "rgba(255,255,255,0.8)" }}>
      <div className="grid grid-cols-[minmax(0,130px)_minmax(0,1fr)] gap-x-4 items-center">
        {rows.map(([vis, lab], i) => (
          <Fragment key={i}>
            <div className="flex flex-col items-center">
              {i === 1 && stem}
              {i > 1 && <ArrowDown className="w-4 h-4 my-0.5" style={{ color: ML.blueLine }} />}
              {vis}
            </div>
            <div className={i === 1 ? "pt-3" : i > 1 ? "pt-5" : ""}>{lab}</div>
          </Fragment>
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold leading-relaxed" style={{ color: INK }}>
        Lines and arrows mean <b>“feeds into”</b>. A result can feed into the next step — and the last box is the answer.
      </p>
    </div>
  );
}
