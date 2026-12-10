// MathLab in the junior look. CTMathLab owns the behaviour (loading the
// problem set, resuming at the first unsolved problem, saving and reporting
// progress); this view draws it: a MathLab bar with a step track through the
// problems, the problem card beside the graph board, a finish banner, and
// chunky navigation.
import { Flask } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ListChecks, PartyPopper } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { AGENT, AgentAvatar } from "@/features/agent/agent";
import { ChartView } from "@/features/mathlab/Charts";
import type { MathLabProblem, MathLabSet } from "@/features/mathlab/types";
import { Ring } from "@/ui/junior/kit";

export function MathLabBar({ set, index, solved, onPick }: { set: MathLabSet | null | undefined; index: number; solved: string[]; onPick: (i: number) => void }) {
  const total = set?.problems.length ?? 0;
  const done = set ? set.problems.filter((p) => solved.includes(p.id)).length : 0;
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      className="k-card mb-5 flex flex-wrap items-center gap-x-6 gap-y-4 p-4 sm:p-5">
      <div className="flex min-w-0 flex-1 basis-72 items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-k-sky-soft" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-sky) / 0.3)" }}>
          <Flask weight="duotone" size={32} color="rgb(var(--k-sky-ink))" />
        </span>
        <div className="min-w-0">
          <h2 className="font-kid text-2xl font-bold leading-tight text-k-ink">MathLab</h2>
          <p className="text-sm font-medium text-k-ink-soft">{AGENT.name} helps you understand and plan each question, then you build its graph — one box at a time.</p>
        </div>
      </div>

      {set && total > 0 && (
        <div className="flex min-w-0 items-center gap-4">
          <Ring value={done} max={total} size={52} stroke={6} color={done === total ? "var(--k-mint)" : "var(--k-primary)"}>
            <span className="text-cap font-bold text-k-ink">{done}/{total}</span>
          </Ring>
          {/* the step track: one node per problem */}
          <nav aria-label="Problems" className="flex items-center overflow-x-auto py-1">
            {set.problems.map((p, i) => {
              const isDone = solved.includes(p.id);
              const now = i === index;
              return (
                <Fragment key={p.id}>
                  {i > 0 && <span aria-hidden="true" className="h-1 w-3 shrink-0 rounded-full sm:w-5" style={{ background: solved.includes(set.problems[i - 1].id) ? "rgb(var(--k-mint))" : "rgb(var(--k-surface-3))" }} />}
                  <button type="button" onClick={() => onPick(i)} aria-current={now ? "step" : undefined}
                    aria-label={`Problem ${p.id}${isDone ? ", solved" : ""}${now ? ", open now" : ""}`}
                    className="relative flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full px-2 text-meta font-bold transition-all"
                    style={now
                      ? { background: "rgb(var(--k-primary))", color: "rgb(var(--k-on-primary))", boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip)), 0 0 0 4px rgb(var(--k-primary) / 0.18)" }
                      : isDone
                        ? { background: "rgb(var(--k-mint))", color: "#fff", boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-mint-lip))" }
                        : { background: "rgb(var(--k-surface-2))", color: "rgb(var(--k-ink-soft))", boxShadow: "inset 0 0 0 2px rgb(var(--k-border))" }}>
                    {isDone && !now ? <Check className="h-4 w-4" strokeWidth={3.2} /> : p.id}
                  </button>
                </Fragment>
              );
            })}
          </nav>
        </div>
      )}
    </motion.section>
  );
}

export function ProblemCard({ problem, index, total }: { problem: MathLabProblem; index: number; total: number }) {
  return (
    <section className="k-card p-5 sm:p-6" aria-label={`Problem ${problem.id}`}>
      <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-k-primary-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-k-primary-ink">
        Problem {problem.id} · {index + 1} of {total}
      </p>
      <p className="text-lead font-semibold leading-relaxed text-k-ink sm:text-lead">{problem.text}</p>
      {problem.chart && (
        // Charts are lesson content: always drawn on a white panel.
        <div className="mt-4 rounded-2xl border-2 border-k-border bg-white p-3">
          <ChartView chart={problem.chart} />
        </div>
      )}
    </section>
  );
}

export function FinishBanner({ total, onQuiz }: { total: number; onQuiz: () => void }) {
  return (
    <motion.section initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
      className="mb-5 flex flex-wrap items-center gap-4 rounded-[28px] border-2 border-k-mint/40 p-4 sm:p-5"
      style={{ background: "linear-gradient(110deg, rgb(var(--k-mint-soft)) 0%, rgb(var(--k-surface)) 80%)" }}>
      <span className="relative shrink-0 rounded-[18px] bg-k-surface p-1.5"><AgentAvatar size={46} /></span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-kid text-xl font-bold text-k-ink"><PartyPopper className="h-5 w-5 text-k-mint-ink" /> All {total} graphs built — MathLab complete!</p>
        <p className="text-sm font-medium text-k-ink-soft">Last step: a 5-question quiz picked just for you.</p>
      </div>
      <button type="button" onClick={onQuiz} className="k-btn k-btn-mint">Continue to the quiz <ArrowRight className="h-5 w-5" /></button>
    </motion.section>
  );
}

export function MathLabNav({ index, total, allSolved, onPrev, onNext, onQuiz }: {
  index: number; total: number; allSolved: boolean; onPrev: () => void; onNext: () => void; onQuiz: () => void;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <button type="button" disabled={index === 0} onClick={onPrev} className="k-btn k-btn-ghost"><ArrowLeft className="h-5 w-5" /> Previous</button>
      <button type="button" onClick={onQuiz} className="text-sm font-semibold text-k-primary-ink underline decoration-2 underline-offset-4">
        {allSolved ? "Take the quiz" : "Skip to the quiz"}
      </button>
      {index < total - 1
        ? <button type="button" onClick={onNext} className="k-btn">Next problem <ArrowRight className="h-5 w-5" /></button>
        : <button type="button" onClick={onQuiz} className="k-btn k-btn-mint"><ListChecks className="h-5 w-5" /> Continue to the quiz</button>}
    </div>
  );
}

export function MathLabMessage({ children }: { children: ReactNode }) {
  return <div className="k-card p-10 text-center font-semibold text-k-ink">{children}</div>;
}
