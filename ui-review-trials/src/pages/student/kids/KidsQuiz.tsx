// The lesson quiz in the junior look (grades 5–6). CTQuiz owns all behaviour —
// picking the questions, locking an answer, keys 1–4 / Enter, saving and
// reporting the attempt — and hands this view its state (same props as the
// other looks' quiz), so every look behaves identically.
//
// Layout: the quiz card exactly in the middle of the page (the intro too), and
// Rio as a coach floating beside it on wide screens (above it on smaller ones),
// reacting to each answer. Under "Question n of 5" the bars are buttons — tap
// one to go back to an answered question (or forward again) — and Previous /
// Next buttons under the card.
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Lightbulb, ListChecks, RotateCcw, Sparkles, Trophy, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { JuniorQuizProps } from "@/pages/student/junior/JuniorQuiz";
import { Ring } from "@/ui/junior/kit";
import { Rio, type RioMood } from "@/ui/junior/Rio";

const LETTERS = ["A", "B", "C", "D"];
const LETTER_TONE = ["sky", "coral", "sun", "mint"] as const;

function useLarge() {
  const q = "(min-width: 1280px)";
  const [on, setOn] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const f = () => setOn(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return on;
}

function Coach({ mood, say }: { mood: RioMood; say: string }) {
  const large = useLarge();
  return (
    <aside aria-label="Rio" className="k-card flex flex-row items-center gap-4 p-4 xl:flex-col xl:items-stretch xl:p-5">
      <div className="relative shrink-0 xl:mx-auto"><Rio mood={mood} size={large ? 160 : 96} /></div>
      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.p key={say} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} aria-live="polite"
            className="rounded-[18px] rounded-tl-[6px] bg-k-primary-soft px-4 py-3 font-kid text-copy-lg font-semibold leading-snug text-k-ink xl:rounded-tl-[18px] xl:text-center">
            {say}
          </motion.p>
        </AnimatePresence>
      </div>
    </aside>
  );
}

export function KidsQuiz(p: JuniorQuizProps) {
  const q = p.questions[p.index];
  const picked = p.chosen[p.index] ?? null;
  const answered = picked !== null;
  const right = answered && picked === q?.answer;
  const total = p.questions.length;
  const great = p.score >= total - 1;
  const [review, setReview] = useState(false);

  const mood: RioMood = p.phase === "intro" ? "wave" : p.phase === "result" ? (great ? "cheer" : "think") : !answered ? "think" : right ? "cheer" : "talk";
  const say = p.phase === "intro" ? "Ready? Five quick questions — you’ll see why after each one."
    : p.phase === "result" ? (great ? "Brilliant work! You really get this." : p.score >= Math.ceil(total / 2) ? "Good effort! Read the ones you missed, then try again." : "Every try makes your brain stronger. Let’s look at why.")
      : !answered ? "Take your time. Read every option before you pick."
        : right ? "Yes! That’s exactly it." : "Almost! Read why, then keep going.";

  if (!p.hasBank) return (
    <main className="relative z-10 mx-auto w-full max-w-[720px] px-4 pb-16 pt-6 font-kidbody">
      <div className="k-card p-10 text-center"><p className="font-kid text-xl font-semibold text-k-ink">This lesson doesn’t have a quiz yet.</p></div>
    </main>
  );

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-120px)] w-full flex-col items-center justify-center px-4 pb-16 pt-2 font-kidbody lg:px-6">
      {/* The card stays exactly centred; Rio floats beside it where there is room, above it otherwise. */}
      <div className="relative w-full max-w-[780px]">
      <div className="mb-4 xl:absolute xl:left-[calc(100%+28px)] xl:top-1/2 xl:mb-0 xl:w-[260px] xl:-translate-y-1/2"><Coach mood={mood} say={say} /></div>
      <div className="min-w-0">
        <AnimatePresence mode="wait">
          {p.phase === "intro" && (
            <motion.section key="intro" className="k-card overflow-hidden !rounded-[30px]" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <div className="bg-k-primary-soft px-6 pb-6 pt-7 sm:px-10 sm:pt-9">
                <p className="inline-flex items-center gap-2 rounded-full bg-k-surface px-3 py-1 text-meta font-bold text-k-primary-ink"><ListChecks className="h-4 w-4" /> Quiz · {p.quizLength} questions</p>
                <h1 className="mt-3 font-kid text-h4 font-bold leading-tight text-k-ink sm:text-h2" style={{ textWrap: "balance" }}>{p.title}</h1>
              </div>
              <div className="px-6 py-7 sm:px-10">
                <p className="max-w-[560px] text-lead font-medium leading-relaxed text-k-ink-soft">
                  Three questions practise the skill and two check the big idea. Pick an answer and you’ll see why straight away.
                </p>
                <div className="mt-6 grid max-w-[520px] grid-cols-3 gap-3">
                  {[["3", "skill questions", "sky"], ["2", "idea checks", "coral"], [p.record ? `${p.record.best}/${p.record.total}` : "—", "your best", "sun"]].map(([v, l, t]) => (
                    <div key={l} className="rounded-[18px] bg-k-surface-2 px-4 py-3">
                      <p className="font-kid text-h4 font-bold leading-none" style={{ color: `rgb(var(--k-${t}-ink, var(--k-${t}-lip)))` }}>{v}</p>
                      <p className="mt-1.5 text-cap font-bold text-k-ink-soft">{l}</p>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={p.start} className="k-btn k-btn-lg mt-8 w-full sm:w-auto sm:min-w-[260px]">
                  {p.record ? "Try the quiz again" : "Start the quiz"} <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </motion.section>
          )}

          {p.phase === "question" && q && (
            <motion.section key={`q-${p.index}-${q.index}`} className="k-card overflow-hidden !rounded-[30px]"
              initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}>
              <div className="px-5 pt-6 sm:px-9 sm:pt-8">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-kid text-copy font-bold text-k-ink-soft">Question <span className="text-k-ink">{p.index + 1}</span> of {total}</p>
                  <span className={`rounded-full px-3 py-1 text-meta font-bold ${q.kind === "skill" ? "bg-k-sky-soft text-k-sky-ink" : "bg-k-coral-soft text-k-coral-ink"}`}>{q.kind === "skill" ? "Skill" : "Idea check"}</span>
                </div>
                <nav className="mt-3 flex gap-1.5" aria-label="Questions">
                  {p.questions.map((qq, i) => {
                    const c = p.chosen[i];
                    const tone = c == null ? (i === p.index ? "bg-k-primary" : "bg-k-surface-3") : c === qq.answer ? "bg-k-mint" : "bg-k-coral";
                    return (
                      <button key={i} type="button" onClick={() => p.goTo(i)} disabled={i > p.reach} aria-current={i === p.index ? "step" : undefined}
                        aria-label={`Question ${i + 1}${c == null ? "" : c === qq.answer ? ", right" : ", wrong"}`}
                        className="group flex h-5 flex-1 items-center disabled:cursor-not-allowed">
                        <span className={`block w-full rounded-full transition-all ${tone} ${i === p.index ? "h-2.5" : "h-2 group-enabled:group-hover:h-2.5"}`} />
                      </button>
                    );
                  })}
                </nav>
                <h2 className="mt-7 font-kid text-h5 font-semibold leading-snug text-k-ink sm:text-h4" style={{ textWrap: "balance" }}>{q.question}</h2>

                <div className="mt-7 grid auto-rows-fr gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Answer options">
                  {q.options.map((o, i) => {
                    const isPicked = picked === o;
                    const isRight = o === q.answer;
                    const state = !answered ? "idle" : isRight ? "right" : isPicked ? "wrong" : "dim";
                    const t = LETTER_TONE[i % 4];
                    return (
                      <motion.button key={o} type="button" role="radio" aria-checked={isPicked} disabled={answered} onClick={() => p.choose(o)}
                        className={`group flex h-full min-h-[72px] w-full items-center gap-4 rounded-[20px] px-4 py-3 text-left text-lead font-semibold leading-snug transition-colors disabled:cursor-default ${state === "right" ? "bg-k-mint-soft text-k-ink" : state === "wrong" ? "bg-k-coral-soft text-k-ink" : state === "dim" ? "bg-k-surface-2 text-k-ink-faint" : "bg-k-surface text-k-ink hover:bg-k-primary-soft"}`}
                        style={{ boxShadow: state === "right" ? "inset 0 0 0 2.5px rgb(var(--k-mint))" : state === "wrong" ? "inset 0 0 0 2.5px rgb(var(--k-coral))" : state === "dim" ? "none" : "inset 0 0 0 1.5px rgb(var(--k-border)), 0 calc(3px * var(--k-lip)) 0 rgb(var(--k-border))" }}
                        whileTap={!answered ? { y: 2 } : undefined}
                        animate={state === "wrong" ? { x: [0, -6, 6, -3, 3, 0] } : state === "right" ? { scale: [1, 1.025, 1] } : {}} transition={{ duration: 0.4 }}>
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] font-kid text-lg font-bold"
                          style={{ background: state === "right" ? "rgb(var(--k-mint))" : state === "wrong" ? "rgb(var(--k-coral))" : state === "dim" ? "rgb(var(--k-surface-3))" : `rgb(var(--k-${t}-soft))`,
                            color: state === "right" || state === "wrong" ? "#fff" : state === "dim" ? "rgb(var(--k-ink-faint))" : `rgb(var(--k-${t}-ink, var(--k-${t}-lip)))` }}>
                          {state === "right" ? <Check className="h-5 w-5" strokeWidth={3.2} /> : state === "wrong" ? <X className="h-5 w-5" strokeWidth={3.2} /> : LETTERS[i]}
                        </span>
                        <span className="min-w-0 flex-1">{o}</span>
                      </motion.button>
                    );
                  })}
                </div>
                {!answered && <p className="mt-5 hidden pb-7 text-center text-meta font-semibold text-k-ink-faint sm:block">Tip: press 1–4 to answer</p>}
                {!answered && <div className="h-6 sm:hidden" />}
              </div>

              {/* Feedback: why, and the button to move on */}
              <AnimatePresence>
                {answered && (
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
                    className={`mt-7 flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-9 ${right ? "bg-k-mint-soft" : "bg-k-coral-soft"}`}>
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${right ? "bg-k-mint" : "bg-k-coral"}`}>
                        {right ? <Sparkles className="h-5 w-5" /> : <Lightbulb className="h-5 w-5" />}
                      </span>
                      <div className="min-w-0">
                        <p className={`font-kid text-lead font-bold ${right ? "text-k-mint-ink" : "text-k-coral-ink"}`}>{right ? "That’s right!" : `The answer is “${q.answer}”`}</p>
                        <p className="mt-0.5 font-medium leading-relaxed text-k-ink">{q.why}</p>
                      </div>
                    </div>
                    <button type="button" onClick={p.next} className={`k-btn k-btn-lg shrink-0 ${right ? "k-btn-mint" : ""}`} autoFocus>
                      {p.index < total - 1 ? "Next question" : p.questions.some((_, i) => p.chosen[i] == null) ? "Answer the skipped one" : "See my score"} <ArrowRight className="h-5 w-5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          )}

          {p.phase === "result" && (
            <motion.section key="result" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="k-card overflow-hidden !rounded-[30px]">
                <div className={`flex flex-col items-center gap-5 px-6 py-8 text-center sm:flex-row sm:text-left sm:px-10 ${great ? "bg-k-mint-soft" : "bg-k-primary-soft"}`}>
                  <Ring value={p.score} max={total} size={136} stroke={14} color={great ? "var(--k-mint)" : "var(--k-primary)"}>
                    <span className="font-kid text-h2 font-bold text-k-ink">{p.score}<span className="text-k-ink-faint">/{total}</span></span>
                  </Ring>
                  <div className="min-w-0">
                    <p className="text-meta font-bold uppercase tracking-[0.1em] text-k-ink-soft">Your score</p>
                    <h1 className="mt-1 font-kid text-h4 font-bold leading-tight text-k-ink sm:text-h3">{p.scoreLine}</h1>
                    <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                      {p.xp !== null && p.xp > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-k-sun px-3.5 py-1.5 font-kid text-copy font-semibold text-[#4a2e00]" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-sun-lip))" }}><Sparkles className="h-4 w-4" /> +{p.xp} XP</span>
                      )}
                      {p.record && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-k-surface px-3.5 py-1.5 text-ui font-bold text-k-primary-ink"><Trophy className="h-4 w-4" /> Best {p.record.best}/{p.record.total} · {p.record.attempts} {p.record.attempts === 1 ? "try" : "tries"}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-3 px-6 py-6 sm:flex-row sm:flex-wrap sm:items-center sm:px-10">
                  <button type="button" onClick={p.onNextLesson} className="k-btn k-btn-lg k-btn-mint min-w-0 sm:order-3 sm:ml-auto">
                    <span className="min-w-0 truncate">{p.nextLessonLabel}</span> <ArrowRight className="h-5 w-5 shrink-0" />
                  </button>
                  <button type="button" onClick={p.retry} className="k-btn k-btn-ghost"><RotateCcw className="h-5 w-5 text-k-primary-ink" /> Try again</button>
                  <button type="button" onClick={p.back.onClick} className="k-btn k-btn-ghost"><p.back.icon className="h-5 w-5 text-k-primary-ink" /> {p.back.label}</button>
                </div>
              </div>

              <section className="k-card mt-5 !rounded-[26px]">
                <button type="button" onClick={() => setReview((v) => !v)} aria-expanded={review} className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left">
                  <span className="font-kid text-lead font-bold text-k-ink">Check your answers <span className="text-k-ink-faint">· {p.score} right, {total - p.score} to learn from</span></span>
                  <ChevronDown className={`h-5 w-5 shrink-0 text-k-ink-soft transition-transform ${review ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence initial={false}>
                  {review && (
                    <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      {p.questions.map((qq, i) => {
                        const ok = p.chosen[i] === qq.answer;
                        return (
                          <li key={qq.index} className="flex items-start gap-3 border-t-[1.5px] border-k-border px-6 py-4">
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${ok ? "bg-k-mint" : "bg-k-coral"}`}>{ok ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}</span>
                            <div className="min-w-0">
                              <p className="font-semibold text-k-ink">{i + 1}. {qq.question}</p>
                              {!ok && <p className="mt-1 text-sm font-semibold text-k-coral-ink">You chose: {p.chosen[i] ?? "—"}</p>}
                              <p className="mt-1 text-sm font-semibold text-k-mint-ink">Answer: {qq.answer}</p>
                              <p className="mt-1 text-sm font-medium text-k-ink-soft">{qq.why}</p>
                            </div>
                          </li>
                        );
                      })}
                    </motion.ol>
                  )}
                </AnimatePresence>
              </section>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Previous / Next, under the card: back to an answered question, or on to the next one reached. */}
        {p.phase === "question" && q && (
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
        )}
      </div>
      </div>
    </main>
  );
}
