// The lesson quiz in the junior look. CTQuiz owns every bit of behaviour —
// picking the 5 questions, locking an answer, keyboard keys,
// saving the attempt and reporting it — and hands this view its state and
// handlers, so both looks always behave identically.
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ListChecks, RotateCcw, Sparkles, Trophy, X, type LucideIcon, ChevronLeft, ChevronRight } from "lucide-react";
import type { QuizQuestion } from "@/features/ct-quiz/pick";
import type { QuizRecord } from "@/features/ct-quiz/store";
import { Icon3D } from "@/ui/junior/Icon3D";
import { Ring } from "@/ui/junior/kit";
import { Rio } from "@/ui/junior/Rio";

const LETTERS = ["A", "B", "C", "D"];
const LETTER_TONE = ["sky", "coral", "sun", "mint"] as const;

export type JuniorQuizProps = {
  hasBank: boolean;
  phase: "intro" | "question" | "result";
  title: string;
  questions: QuizQuestion[];
  index: number;
  chosen: (string | null)[];
  score: number;
  record: QuizRecord | null;
  xp: number | null;
  quizLength: number;
  scoreLine: string;
  back: { label: string; icon: LucideIcon; onClick: () => void };
  onNextLesson: () => void;
  nextLessonLabel: string;
  start: () => void;
  choose: (option: string) => void;
  next: () => void;
  retry: () => void;
  /** The furthest question the student may move to (answered ones and the first open one). */
  reach: number;
  /** Move to a question (back to review an answer, or forward again). */
  goTo: (i: number) => void;
};

export function JuniorQuiz(p: JuniorQuizProps) {
  const q = p.questions[p.index];
  const picked = p.chosen[p.index] ?? null;
  const answered = picked !== null;
  const total = p.questions.length;
  const great = p.score >= total - 1;

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-96px)] w-full max-w-[960px] flex-col justify-center px-4 pb-16 pt-2 font-kidbody">
      {!p.hasBank && (
        <div className="k-card p-10 text-center"><p className="font-kid text-xl font-semibold text-k-ink">This lesson doesn’t have a quiz yet.</p></div>
      )}

      <AnimatePresence mode="wait">
        {p.hasBank && p.phase === "intro" && (
          <motion.section key="intro" className="k-card relative overflow-hidden p-7 sm:p-10 text-center"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <span aria-hidden="true" className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-k-primary-soft" />
            <span aria-hidden="true" className="absolute -right-10 bottom-[-60px] h-40 w-40 rounded-full bg-k-sun-soft" />
            <div className="relative mx-auto -mt-4 -mb-2 w-fit"><Rio mood="wave" size={170} /></div>
            <p className="relative inline-flex items-center gap-2 rounded-full bg-k-primary-soft px-3.5 py-1.5 text-sm font-extrabold text-k-primary-ink">
              <ListChecks className="h-4 w-4" /> Quiz time · {p.quizLength} questions
            </p>
            <h2 className="relative mt-3 font-kid text-3xl sm:text-4xl font-bold text-k-ink">{p.title}</h2>
            <p className="relative mx-auto mt-3 max-w-lg text-lead font-semibold text-k-ink-soft">
              Five questions picked just for you: three to practise the skill and two to check the big idea. Pick an answer and you’ll see why straight away.
            </p>
            <div className="relative mt-6 flex flex-wrap justify-center gap-3">
              {[["3", "skill questions", "sky"], ["2", "idea checks", "coral"], [p.record ? `${p.record.best}/${p.record.total}` : "—", "your best", "sun"]].map(([v, l, t]) => (
                <span key={l} className="rounded-[20px] border-2 border-k-border bg-k-surface-2 px-5 py-2.5 text-left">
                  <span className="block font-kid text-2xl font-bold leading-none" style={{ color: `rgb(var(--k-${t}-ink))` }}>{v}</span>
                  <span className="mt-1 block text-xs font-extrabold text-k-ink-soft">{l}</span>
                </span>
              ))}
            </div>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={p.start} className="k-btn k-btn-lg k-btn-sun">
                {p.record ? "Try the quiz again" : "Start the quiz"} <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </motion.section>
        )}

        {p.hasBank && p.phase === "question" && q && (
          <motion.section key={`q-${p.index}-${q.index}`} className="mx-auto w-full"
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            {/* Progress track */}
            <nav className="mx-auto mb-5 flex max-w-[640px] items-center gap-2" aria-label={`Question ${p.index + 1} of ${total}`}>
              {p.questions.map((qq, i) => {
                const c = p.chosen[i];
                const cls = c == null ? (i === p.index ? "bg-k-primary" : "bg-k-surface-3") : c === qq.answer ? "bg-k-mint" : "bg-k-coral";
                // Each bar is a button: back to an answered question, or forward again.
                return (
                  <button key={i} type="button" onClick={() => p.goTo(i)} disabled={i > p.reach} aria-current={i === p.index ? "step" : undefined}
                    aria-label={`Question ${i + 1}${c == null ? "" : c === qq.answer ? ", right" : ", wrong"}`}
                    className={`relative h-3.5 flex-1 rounded-full ${cls} transition-[colors,transform] enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed`}
                    style={i === p.index ? { boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" } : undefined}>
                    {c != null && <span className="absolute inset-0 flex items-center justify-center text-white">{c === qq.answer ? <Check className="h-3 w-3" strokeWidth={4} /> : <X className="h-3 w-3" strokeWidth={4} />}</span>}
                  </button>
                );
              })}
            </nav>

            <div className="k-card px-5 py-7 text-center sm:px-10 sm:py-10">
              {/* which question, and what kind */}
              <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-full bg-k-primary px-3.5 py-1.5 text-sm font-semibold text-k-on-primary" style={{ boxShadow: "0 calc(2px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }}>
                  Question {p.index + 1} of {total}
                </span>
                <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${q.kind === "skill" ? "bg-k-sky-soft text-k-sky-ink" : "bg-k-coral-soft text-k-coral-ink"}`}>
                  {q.kind === "skill" ? "Skill" : "Idea check"}
                </span>
              </div>

              {/* the question, centred */}
              <h2 className="mx-auto max-w-[720px] font-kid text-h5 font-semibold leading-snug text-k-ink sm:text-h3" style={{ textWrap: "balance" }}>{q.question}</h2>

              {/* the options: an even grid of equal-size tiles */}
              <div className="mx-auto mt-8 grid max-w-[780px] auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4" role="radiogroup" aria-label="Answer options">
                {q.options.map((o, i) => {
                  const isPicked = picked === o;
                  const isRight = o === q.answer;
                  const state = !answered ? "idle" : isRight ? "right" : isPicked ? "wrong" : "dim";
                  const t = LETTER_TONE[i % 4];
                  const face = state === "right" ? "bg-k-mint-soft border-k-mint text-k-ink" : state === "wrong" ? "bg-k-coral-soft border-k-coral text-k-ink" : state === "dim" ? "bg-k-surface-2 border-transparent text-k-ink-faint" : "bg-k-surface border-k-border text-k-ink hover:border-k-primary";
                  const lip = state === "right" ? "var(--k-mint-lip)" : state === "wrong" ? "var(--k-coral-lip)" : "var(--k-border)";
                  return (
                    <motion.button key={o} type="button" role="radio" aria-checked={isPicked} disabled={answered} onClick={() => p.choose(o)}
                      className={`flex h-full min-h-[76px] w-full items-center gap-4 rounded-[22px] border-2 px-4 py-3.5 text-left text-lead font-semibold leading-snug transition-colors disabled:cursor-default sm:px-5 ${face}`}
                      style={{ boxShadow: state === "dim" ? "none" : `0 calc(4px * var(--k-lip)) 0 rgb(${lip})` }}
                      whileHover={!answered ? { y: -2 } : undefined} whileTap={!answered ? { y: 3, boxShadow: `0 calc(1px * var(--k-lip)) 0 rgb(${lip})` } : undefined}
                      animate={state === "wrong" ? { x: [0, -7, 7, -4, 4, 0] } : state === "right" ? { scale: [1, 1.03, 1] } : {}} transition={{ duration: 0.4 }}>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-lg font-bold text-white"
                        style={{ background: state === "right" ? "rgb(var(--k-mint))" : state === "wrong" ? "rgb(var(--k-coral))" : state === "dim" ? "rgb(var(--k-surface-3))" : `rgb(var(--k-${t}))`,
                          boxShadow: state === "dim" ? "none" : `0 calc(3px * var(--k-lip)) 0 rgb(var(--k-${state === "right" ? "mint" : state === "wrong" ? "coral" : t}-lip))`, color: t === "sun" && state === "idle" ? "#4a2e00" : undefined }}>
                        {state === "right" ? <Check className="h-5 w-5" strokeWidth={3.2} /> : state === "wrong" ? <X className="h-5 w-5" strokeWidth={3.2} /> : LETTERS[i]}
                      </span>
                      <span className="min-w-0 flex-1">{o}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* why, once answered */}
              <AnimatePresence>
                {answered && (
                  <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} aria-live="polite"
                    className={`mx-auto mt-6 flex max-w-[780px] items-start gap-4 rounded-[22px] border-2 p-4 text-left ${picked === q.answer ? "bg-k-mint-soft border-k-mint/50" : "bg-k-coral-soft border-k-coral/50"}`}>
                    <Icon3D icon={picked === q.answer ? Sparkles : X} tone={picked === q.answer ? "mint" : "coral"} size={46} round />
                    <div className="min-w-0 flex-1">
                      <p className={`font-kid text-xl font-semibold ${picked === q.answer ? "text-k-mint-ink" : "text-k-coral-ink"}`}>
                        {picked === q.answer ? "That's right!" : `Not quite — the answer is “${q.answer}”.`}
                      </p>
                      <p className="mt-1 font-medium leading-relaxed text-k-ink">{q.why}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* next, centred */}
              <p className="mt-8 hidden text-xs font-semibold text-k-ink-faint sm:block">Tip: press 1–4 to answer, Enter to continue.</p>
            </div>

            {/* Previous / Next, under the card: back to an answered question, or on to the next one reached. */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <button type="button" onClick={() => p.goTo(p.index - 1)} disabled={p.index === 0} className="k-btn k-btn-ghost">
                <ChevronLeft className="h-5 w-5" /> Previous
              </button>
              {p.index < total - 1
                ? <button type="button" onClick={() => p.goTo(p.index + 1)} className="k-btn k-btn-ghost">Next <ChevronRight className="h-5 w-5" /></button>
                : <button type="button" onClick={p.next} disabled={!answered} className="k-btn">
                    {p.questions.some((_, i) => p.chosen[i] == null) ? "Answer the skipped one" : "See my score"} <ArrowRight className="h-5 w-5" />
                  </button>}
            </div>
          </motion.section>
        )}

        {p.hasBank && p.phase === "result" && (
          <motion.section key="result" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="k-card relative overflow-hidden p-7 sm:p-9 text-center">
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-40 ${great ? "bg-k-mint-soft" : "bg-k-primary-soft"}`} style={{ maskImage: "linear-gradient(#000, transparent)", WebkitMaskImage: "linear-gradient(#000, transparent)" }} />
              <div className="relative flex flex-wrap items-center justify-center gap-4 sm:gap-8">
                <Rio mood={great ? "cheer" : "think"} size={170} />
                <Ring value={p.score} max={total} size={140} stroke={14} color={great ? "var(--k-mint)" : "var(--k-primary)"}>
                  <span className="font-kid text-4xl font-bold text-k-ink">{p.score}<span className="text-k-ink-faint">/{total}</span></span>
                </Ring>
              </div>
              <h2 className="relative mt-3 font-kid text-3xl font-bold text-k-ink">{p.scoreLine}</h2>
              <div className="relative mt-4 flex flex-wrap justify-center gap-2">
                {p.xp !== null && p.xp > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-k-sun px-4 py-2 font-kid font-semibold text-[#4a2e00]" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-sun-lip))" }}>
                    <Sparkles className="h-4 w-4" /> +{p.xp} XP
                  </span>
                )}
                {p.record && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-k-primary-soft px-4 py-2 text-sm font-extrabold text-k-primary-ink">
                    <Trophy className="h-4 w-4" /> Best {p.record.best}/{p.record.total} · {p.record.attempts} attempt{p.record.attempts === 1 ? "" : "s"}
                  </span>
                )}
              </div>
              <div className="relative mt-7 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={p.retry} className="k-btn k-btn-ghost"><RotateCcw className="h-5 w-5 text-k-primary-ink" /> Try again</button>
                <button type="button" onClick={p.back.onClick} className="k-btn k-btn-ghost"><p.back.icon className="h-5 w-5 text-k-primary-ink" /> {p.back.label}</button>
                <button type="button" onClick={p.onNextLesson} className="k-btn k-btn-mint">
                  <span className="max-w-[60vw] truncate sm:max-w-[320px]">{p.nextLessonLabel}</span> <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            <h3 className="mt-8 mb-3 px-1 font-kid text-2xl font-semibold text-k-ink">Your answers</h3>
            <ol className="flex flex-col gap-3">
              {p.questions.map((qq, i) => {
                const right = p.chosen[i] === qq.answer;
                return (
                  <motion.li key={qq.index} className="k-card !rounded-[22px] p-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                    <div className="flex items-start gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${right ? "bg-k-mint" : "bg-k-coral"}`}>
                        {right ? <Check className="h-5 w-5" strokeWidth={3} /> : <X className="h-5 w-5" strokeWidth={3} />}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-k-ink">{i + 1}. {qq.question}</p>
                        {!right && <p className="mt-1 text-sm font-bold text-k-coral-ink">You chose: {p.chosen[i] ?? "—"}</p>}
                        <p className="mt-1 text-sm font-bold text-k-mint-ink">Answer: {qq.answer}</p>
                        <p className="mt-1 text-sm font-semibold text-k-ink-soft">{qq.why}</p>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
