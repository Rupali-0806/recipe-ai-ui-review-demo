// MathLab in the junior look (grades 5–6). CTMathLab owns the behaviour (loading
// the problem set, resuming at the first unsolved problem, saving and reporting
// progress) and the graph board itself (features/mathlab/GraphBoard); this file
// draws the page around it:
//   a header with the problem trail (one stone per problem: solved, now, to do),
//   the problem card beside the board, a celebration when every graph is built,
//   and a bar fixed to the bottom of the screen to move between problems.
import { Flask } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ListChecks, PartyPopper } from "lucide-react";
import type { ReactNode } from "react";
import { AGENT } from "@/features/agent/agent";
import { ChartView } from "@/features/mathlab/Charts";
import type { MathLabProblem, MathLabSet } from "@/features/mathlab/types";
import { Rio } from "@/ui/junior/Rio";

export function KidsMathLabHeader({ set, index, solved, onPick }: { set: MathLabSet | null | undefined; index: number; solved: string[]; onPick: (i: number) => void }) {
  const total = set?.problems.length ?? 0;
  const done = set ? set.problems.filter((p) => solved.includes(p.id)).length : 0;
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
      className="k-card mb-5 flex flex-col gap-5 !rounded-[26px] p-5 sm:p-6 xl:flex-row xl:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-k-sky" style={{ boxShadow: "0 calc(4px * var(--k-lip)) 0 rgb(var(--k-sky-lip))" }}>
          <Flask weight="duotone" size={30} color="#fff" />
        </span>
        <div className="min-w-0">
          <h2 className="font-kid text-h5 font-bold leading-tight text-k-ink">MathLab</h2>
          <p className="text-ui font-medium text-k-ink-soft">{AGENT.name} helps you understand and plan each problem, then you build its graph.</p>
        </div>
      </div>

      {set && total > 0 && (
        <div className="min-w-0">
          <p className="mb-2 text-meta font-bold text-k-ink-soft"><b className="text-k-ink">{done}</b> of {total} graphs built</p>
          <nav aria-label="Problems" className="k-noscroll flex items-center overflow-x-auto pb-1">
            {set.problems.map((p, i) => {
              const isDone = solved.includes(p.id);
              const now = i === index;
              return (
                <div key={p.id} className="flex shrink-0 items-center">
                  {i > 0 && <span aria-hidden="true" className="h-1.5 w-4 rounded-full sm:w-6" style={{ background: solved.includes(set.problems[i - 1].id) ? "rgb(var(--k-mint))" : "rgb(var(--k-surface-3))" }} />}
                  <button type="button" onClick={() => onPick(i)} aria-current={now ? "step" : undefined}
                    aria-label={`Problem ${p.id}${isDone ? ", solved" : ""}${now ? ", open now" : ""}`}
                    className="relative flex h-11 min-w-11 items-center justify-center rounded-full px-2 font-kid text-meta font-bold transition-transform hover:-translate-y-0.5"
                    style={now
                      ? { background: "rgb(var(--k-primary))", color: "rgb(var(--k-on-primary))", boxShadow: "0 calc(4px * var(--k-lip)) 0 rgb(var(--k-primary-lip)), 0 0 0 5px rgb(var(--k-primary) / 0.16)" }
                      : isDone ? { background: "rgb(var(--k-mint))", color: "#fff", boxShadow: "0 calc(4px * var(--k-lip)) 0 rgb(var(--k-mint-lip))" }
                        : { background: "rgb(var(--k-surface))", color: "rgb(var(--k-ink-soft))", boxShadow: "inset 0 0 0 2px rgb(var(--k-border)), 0 calc(3px * var(--k-lip)) 0 rgb(var(--k-border))" }}>
                    {isDone && !now ? <Check className="h-5 w-5" strokeWidth={3.2} /> : p.id}
                  </button>
                </div>
              );
            })}
          </nav>
        </div>
      )}
    </motion.section>
  );
}

export function KidsProblemCard({ problem, index, total }: { problem: MathLabProblem; index: number; total: number }) {
  return (
    <section className="k-card overflow-hidden !rounded-[24px]" aria-label={`Problem ${problem.id}`}>
      <div className="flex items-center justify-between gap-3 bg-k-sky-soft px-5 py-3">
        <span className="font-kid text-copy font-bold text-k-sky-ink">Problem {problem.id}</span>
        <span className="text-meta font-bold text-k-sky-ink/80">{index + 1} of {total}</span>
      </div>
      <div className="p-5 sm:p-6">
        <p className="text-lead font-semibold leading-relaxed text-k-ink sm:text-lead">{problem.text}</p>
        {problem.chart && (
          // Charts are lesson content: always drawn on a white panel.
          <div className="mt-4 rounded-[18px] border-[1.5px] border-k-border bg-white p-3"><ChartView chart={problem.chart} /></div>
        )}
      </div>
    </section>
  );
}

export function KidsFinish({ total, onQuiz }: { total: number; onQuiz: () => void }) {
  return (
    <motion.section initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
      className="k-card mb-5 flex flex-col items-center gap-4 overflow-hidden !rounded-[26px] bg-k-mint-soft p-5 text-center sm:flex-row sm:p-6 sm:text-left">
      <div className="-my-4 shrink-0"><Rio mood="cheer" size={120} /></div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center justify-center gap-2 font-kid text-h5 font-bold text-k-ink sm:justify-start"><PartyPopper className="h-6 w-6 text-k-mint-ink" /> All {total} graphs built!</p>
        <p className="mt-1 text-copy font-semibold text-k-ink-soft">MathLab complete. Last step: a 5-question quiz picked just for you.</p>
      </div>
      <button type="button" onClick={onQuiz} className="k-btn k-btn-lg k-btn-mint shrink-0">Go to the quiz <ArrowRight className="h-5 w-5" /></button>
    </motion.section>
  );
}

/** Moving between problems: a bar fixed to the bottom of the screen. */
export function KidsMathLabNav({ index, total, allSolved, onPrev, onNext, onQuiz }: {
  index: number; total: number; allSolved: boolean; onPrev: () => void; onNext: () => void; onQuiz: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-k-border bg-k-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button type="button" disabled={index === 0} onClick={onPrev} className="k-btn k-btn-ghost"><ArrowLeft className="h-5 w-5" /><span className="hidden sm:inline">Previous</span></button>
        <div className="flex flex-col items-center">
          <span className="font-kid text-copy font-bold text-k-ink">Problem {index + 1} of {total}</span>
          <button type="button" onClick={onQuiz} className="text-meta font-semibold text-k-primary-ink hover:underline">{allSolved ? "Take the quiz" : "Skip to the quiz"}</button>
        </div>
        {index < total - 1
          ? <button type="button" onClick={onNext} className="k-btn"><span className="hidden sm:inline">Next problem</span><span className="sm:hidden">Next</span> <ArrowRight className="h-5 w-5" /></button>
          : <button type="button" onClick={onQuiz} className="k-btn k-btn-mint"><ListChecks className="h-5 w-5" /><span className="hidden sm:inline">Go to the quiz</span><span className="sm:hidden">Quiz</span></button>}
      </div>
    </div>
  );
}

export function KidsMathLabMessage({ children }: { children: ReactNode }) {
  return <div className="k-card !rounded-[26px] p-10 text-center font-semibold text-k-ink">{children}</div>;
}
