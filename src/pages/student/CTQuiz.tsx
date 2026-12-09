// The quiz that closes every CT lesson (route /student/ct/:capsuleId/quiz),
// after its MathLab (or straight after the lesson for the 9 lessons without
// one). Each student gets 5 multiple-choice questions picked for them from
// the lesson's bank of 10 — 3 practising the lesson's skill and 2 checking
// the idea (see features/ct-quiz/pick). A question locks as soon as an option
// is chosen and explains the right answer; the result is reported to the
// server so teachers and parents see it.
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, Check, FlaskConical, ListChecks, PlayCircle, RotateCcw, Sparkles, Trophy, Volume2, VolumeX, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { reportQuizResult } from "@/api/portal";
import { PastelBlobBackdrop } from "@/components/ui/PastelBlobBackdrop";
import { RAI, Ring } from "@/components/rai/ui";
import { useAuth } from "@/context/AuthContext";
import { CT_LESSONS, findLesson } from "@/features/ct/catalog";
import { useGenerated } from "@/features/generated/registry";
import { quizFor } from "@/features/ct-quiz/bank";
import { pickQuiz, QUIZ_LENGTH, type QuizQuestion } from "@/features/ct-quiz/pick";
import { readQuizRecord, recordQuizAttempt, type QuizRecord } from "@/features/ct-quiz/store";
import { hasMathLab } from "@/features/mathlab/data";
import { useGuideVoice } from "@/features/mathlab/voice";
import { CTLessonHeader, LessonLoading, LessonNotFound } from "@/pages/student/CTCapsuleActivity";
import { AskRai, pageText } from "@/features/doubts/AskRai";

const LETTERS = ["A", "B", "C", "D"];
const panel = {
  background: "rgba(255,255,255,0.6)", borderColor: "rgba(255,255,255,0.8)",
  backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", boxShadow: "0 24px 60px -24px rgba(35,40,80,0.35)",
} as const;

type Phase = "intro" | "question" | "result";

function scoreLine(score: number, total: number) {
  if (score === total) return "Perfect score — every answer right!";
  if (score >= total - 1) return "Excellent work — nearly all correct.";
  if (score >= Math.ceil(total / 2)) return "Good effort — review the ones you missed below.";
  return "Keep going — read the explanations, then try again.";
}

export function CTQuiz() {
  const { capsuleId = "" } = useParams<{ capsuleId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const gen = useGenerated(capsuleId);
  const lesson = findLesson(capsuleId);
  const bank = useMemo(() => (lesson ? quizFor(lesson.id) : null), [lesson, gen.entry]);
  const voice = useGuideVoice({ appVoice: true });

  const [record, setRecord] = useState<QuizRecord | null>(() => readQuizRecord(sid, capsuleId));
  const [attempt, setAttempt] = useState(() => readQuizRecord(sid, capsuleId)?.attempts ?? 0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<(string | null)[]>([]);
  const [xp, setXp] = useState<number | null>(null);

  const questions: QuizQuestion[] = useMemo(() => (bank ? pickQuiz(bank, sid, capsuleId, attempt) : []), [bank, sid, capsuleId, attempt]);

  useEffect(() => {
    setPhase("intro"); setIndex(0); setChosen([]); setXp(null);
    const r = readQuizRecord(sid, capsuleId);
    setRecord(r); setAttempt(r?.attempts ?? 0);
  }, [sid, capsuleId]);

  useEffect(() => () => voice.stop(), [voice.stop]); // silence when leaving

  const q = questions[index];
  const picked = chosen[index] ?? null;
  const answered = picked !== null;
  const score = chosen.filter((c, i) => c !== null && c === questions[i]?.answer).length;

  const readAloud = useCallback((qq: QuizQuestion | undefined) => {
    if (!qq) return;
    voice.say([qq.question, ...qq.options.map((o, i) => `${LETTERS[i]}: ${o}.`)]);
  }, [voice]);

  // Read each new question aloud (the voice can be switched off).
  useEffect(() => {
    if (phase === "question" && q && !answered) readAloud(q);
    // Only when the question changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, attempt]);

  const start = () => { setChosen([]); setIndex(0); setXp(null); setPhase("question"); };

  const choose = (option: string) => {
    if (!q || answered) return;
    const next = [...chosen];
    next[index] = option;
    setChosen(next);
    const right = option === q.answer;
    voice.say([right ? "That's right!" : `Not quite. The answer is ${q.answer}.`, q.why]);
  };

  const finish = () => {
    voice.stop();
    const total = questions.length;
    const answers = questions.map((qq, i) => ({ question: qq.question, selected: chosen[i] ?? null, correct_answer: qq.answer, is_correct: chosen[i] === qq.answer }));
    const final = answers.filter((a) => a.is_correct).length;
    setRecord(recordQuizAttempt(sid, capsuleId, final, total));
    setPhase("result");
    if (final >= total - 1) confetti({ particleCount: 140, spread: 80, origin: { y: 0.55 }, colors: ["#7d6fea", "#5B6EE8", "#97A2F0", "#fbcfe8", "#bbf7d0"] });
    voice.say([`You scored ${final} out of ${total}.`, scoreLine(final, total)]);
    if (user?.role === "student") {
      reportQuizResult({ capsule_id: capsuleId, score: final, total, answers }).then((r) => setXp(r.xp_awarded)).catch(() => setXp(null));
    }
  };

  const next = () => (index < questions.length - 1 ? setIndex((i) => i + 1) : finish());

  // Keyboard: 1–4 or A–D chooses, Enter moves on.
  useEffect(() => {
    if (phase !== "question") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toUpperCase();
      const at = "1234".includes(k) ? +k - 1 : LETTERS.indexOf(k);
      if (q && !answered && at >= 0 && at < q.options.length) { e.preventDefault(); choose(q.options[at]); }
      else if (answered && e.key === "Enter") { e.preventDefault(); next(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (gen.loading || gen.error) return <LessonLoading error={gen.error} />;
  if (!lesson) return <LessonNotFound />;

  const at = CT_LESSONS.findIndex((l) => l.id === lesson.id);
  const nextLesson = CT_LESSONS[at + 1] && CT_LESSONS[at + 1].grade === lesson.grade && CT_LESSONS[at + 1].unit === lesson.unit ? CT_LESSONS[at + 1] : null;
  const back = hasMathLab(lesson.id)
    ? { label: "Back to MathLab", icon: FlaskConical, to: `/student/ct/${lesson.id}/mathlab` }
    : { label: "Back to the lesson", icon: PlayCircle, to: `/student/ct/${lesson.id}` };

  return (
    <div className="relative min-h-screen">
      <div className="fixed inset-0"><PastelBlobBackdrop /></div>
      <CTLessonHeader lesson={lesson} mode="quiz" />

      <main className="relative z-10 mx-auto w-full max-w-[860px] px-4 pb-12 pt-2">
        {!bank && (
          <div className="rounded-[28px] border p-10 text-center" style={panel}>
            <p className="font-semibold" style={{ color: RAI.ink }}>This lesson doesn’t have a quiz yet.</p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {bank && phase === "intro" && (
            <motion.section key="intro" className="rounded-[28px] border p-7 sm:p-10 text-center" style={panel}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <motion.span className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                style={{ background: RAI.gradientViolet, boxShadow: "0 16px 30px -14px rgba(91,110,232,0.9)" }}
                initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
                <ListChecks className="w-8 h-8 text-white" />
              </motion.span>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em]" style={{ color: RAI.violet }}>Quiz · {QUIZ_LENGTH} questions</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-1" style={{ color: RAI.ink }}>{lesson.title}</h2>
              <p className="text-sm sm:text-base mt-3 max-w-lg mx-auto" style={{ color: RAI.inkSoft }}>
                Five questions picked just for you from this lesson: three to practise the skill and two to check the big idea.
                Pick an answer and you’ll see why it’s right straight away.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-5">
                {[["3", "skill questions"], ["2", "idea checks"], [record ? `${record.best}/${record.total}` : "—", "your best"]].map(([v, l]) => (
                  <span key={l} className="rounded-2xl px-4 py-2 border text-left" style={{ background: "rgba(255,255,255,0.75)", borderColor: RAI.line }}>
                    <span className="block font-display text-lg font-extrabold leading-none" style={{ color: RAI.ink }}>{v}</span>
                    <span className="block text-[11px] font-bold mt-1" style={{ color: RAI.inkFaint }}>{l}</span>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap justify-center items-center gap-2 mt-7">
                <button type="button" onClick={start}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-base font-extrabold text-white transition-transform hover:-translate-y-0.5"
                  style={{ background: RAI.gradient, boxShadow: "0 14px 28px -14px rgba(91,110,232,0.95)" }}>
                  {record ? "Try the quiz again" : "Start the quiz"} <ArrowRight className="w-5 h-5" />
                </button>
                {voice.supported && (
                  <button type="button" onClick={voice.toggle} aria-pressed={voice.enabled}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-sm font-bold border"
                    style={{ background: "rgba(255,255,255,0.75)", borderColor: RAI.line, color: RAI.ink }}>
                    {voice.enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} Read aloud {voice.enabled ? "on" : "off"}
                  </button>
                )}
              </div>
            </motion.section>
          )}

          {bank && phase === "question" && q && (
            <motion.section key={`q-${attempt}-${index}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
              {/* Progress */}
              <div className="flex items-center gap-1.5 mb-4" aria-label={`Question ${index + 1} of ${questions.length}`}>
                {questions.map((qq, i) => {
                  const c = chosen[i];
                  const bg = c == null ? (i === index ? "linear-gradient(90deg, #a79cf5, #5B6EE8)" : "rgba(255,255,255,0.7)")
                    : c === qq.answer ? "linear-gradient(90deg, #6ee7a8, #22c55e)" : "linear-gradient(90deg, #fca5a5, #ef4444)";
                  return <span key={i} className="h-2.5 flex-1 rounded-full transition-all" style={{ background: bg, boxShadow: i === index ? `0 0 0 3px ${RAI.violet}33, 0 4px 10px -4px ${RAI.violet}` : "inset 0 1px 2px rgba(31,36,64,0.08)" }} />;
                })}
              </div>

              <div className="rounded-[28px] border p-6 sm:p-8" style={panel}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: `${RAI.violet}1c`, color: RAI.violet }}>
                    Question {index + 1} of {questions.length}
                  </span>
                  <span className="rounded-full px-3 py-1 text-xs font-extrabold" style={q.kind === "skill"
                    ? { background: `${RAI.blue}18`, color: RAI.blue } : { background: RAI.peach, color: RAI.peachInk }}>
                    {q.kind === "skill" ? "Skill" : "Idea check"}
                  </span>
                  {voice.supported && (
                    <button type="button" onClick={() => (voice.enabled ? readAloud(q) : voice.toggle())}
                      className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold border"
                      style={{ background: "rgba(255,255,255,0.75)", borderColor: RAI.line, color: RAI.ink }}
                      aria-label={voice.enabled ? "Read the question aloud" : "Turn reading aloud on"}>
                      {voice.enabled ? <Volume2 className={`w-3.5 h-3.5 ${voice.speaking ? "animate-pulse" : ""}`} /> : <VolumeX className="w-3.5 h-3.5" />}
                      {voice.enabled ? "Read aloud" : "Voice off"}
                    </button>
                  )}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-snug" style={{ color: RAI.ink }}>{q.question}</h2>

                <div className="grid gap-2.5 mt-6 sm:grid-cols-2" role="radiogroup" aria-label="Answer options">
                  {q.options.map((o, i) => {
                    const isPicked = picked === o;
                    const isRight = o === q.answer;
                    const state = !answered ? "idle" : isRight ? "right" : isPicked ? "wrong" : "dim";
                    const styles = {
                      // Raised cards: a soft gradient and a lifted shadow; the right answer glows.
                      idle: { background: "linear-gradient(180deg, #ffffff 0%, #f7f6ff 100%)", borderColor: "rgba(110,100,210,0.18)", color: RAI.ink,
                        boxShadow: "0 1px 0 #fff inset, 0 4px 0 rgba(110,100,210,0.12), 0 14px 24px -18px rgba(52,44,140,0.5)" },
                      right: { background: "linear-gradient(180deg, #ecfdf3 0%, #d1fae1 100%)", borderColor: "#4ade80", color: "#14532d",
                        boxShadow: "0 0 0 4px rgba(74,222,128,0.18), 0 16px 28px -16px rgba(22,163,74,0.6)" },
                      wrong: { background: "linear-gradient(180deg, #fff5f5 0%, #fee2e2 100%)", borderColor: "#f87171", color: "#7f1d1d" },
                      dim: { background: "rgba(255,255,255,0.5)", borderColor: "transparent", color: "rgba(31,36,64,0.45)" },
                    }[state];
                    return (
                      <motion.button key={o} type="button" role="radio" aria-checked={isPicked} disabled={answered}
                        onClick={() => choose(o)}
                        className="flex items-start gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm sm:text-base font-bold transition-colors disabled:cursor-default"
                        style={styles}
                        whileHover={!answered ? { y: -2 } : undefined} whileTap={!answered ? { scale: 0.98 } : undefined}
                        animate={state === "wrong" ? { x: [0, -6, 6, -4, 4, 0] } : state === "right" ? { scale: [1, 1.03, 1] } : {}}
                        transition={{ duration: 0.4 }}>
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-extrabold"
                          style={state === "right" ? { background: "#22c55e", color: "#fff" }
                            : state === "wrong" ? { background: "#ef4444", color: "#fff" }
                            : { background: `${RAI.violet}1c`, color: RAI.violet }}>
                          {state === "right" ? <Check className="w-4 h-4" /> : state === "wrong" ? <X className="w-4 h-4" /> : LETTERS[i]}
                        </span>
                        <span className="pt-0.5">{o}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence>
                  {answered && (
                    <motion.div className="mt-5 rounded-2xl p-4 flex gap-3 items-start" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      style={{ background: picked === q.answer ? "rgba(220,252,231,0.85)" : "rgba(254,226,226,0.85)" }} aria-live="polite">
                      <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: picked === q.answer ? "#22c55e" : "#ef4444" }}>
                        {picked === q.answer ? <Sparkles className="w-4 h-4 text-white" /> : <X className="w-4 h-4 text-white" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold" style={{ color: picked === q.answer ? "#14532d" : "#7f1d1d" }}>
                          {picked === q.answer ? "That's right!" : `Not quite — the answer is “${q.answer}”.`}
                        </p>
                        <p className="text-sm mt-1 leading-relaxed" style={{ color: RAI.ink }}>{q.why}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex items-center justify-between gap-3 mt-6">
                  <p className="text-xs font-semibold hidden sm:block" style={{ color: RAI.inkFaint }}>Tip: press 1–4 to answer, Enter to continue.</p>
                  <button type="button" onClick={next} disabled={!answered}
                    className="ml-auto inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white disabled:opacity-40 transition-transform hover:-translate-y-0.5"
                    style={{ background: RAI.gradient, boxShadow: "0 12px 24px -14px rgba(91,110,232,0.95)" }}>
                    {index < questions.length - 1 ? "Next question" : "See my score"} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {bank && phase === "result" && (
            <motion.section key="result" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="rounded-[28px] border p-7 sm:p-9 text-center" style={panel}>
                <Ring value={score} max={questions.length} size={120} stroke={11} color={score >= questions.length - 1 ? "#22c55e" : RAI.violet}
                  label={<span className="font-display text-3xl">{score}/{questions.length}</span>} />
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-4" style={{ color: RAI.ink }}>{scoreLine(score, questions.length)}</h2>
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  {xp !== null && xp > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: RAI.amber, color: RAI.amberInk }}>
                      <Sparkles className="w-4 h-4" /> +{xp} XP
                    </span>
                  )}
                  {record && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: `${RAI.violet}18`, color: RAI.violet }}>
                      <Trophy className="w-4 h-4" /> Best {record.best}/{record.total} · {record.attempts} attempt{record.attempts === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-2 mt-7">
                  <button type="button" onClick={() => { setAttempt((a) => a + 1); start(); }}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold border"
                    style={{ background: "rgba(255,255,255,0.8)", borderColor: RAI.line, color: RAI.ink }}>
                    <RotateCcw className="w-4 h-4" /> Try again
                  </button>
                  <button type="button" onClick={() => navigate(back.to)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold border"
                    style={{ background: "rgba(255,255,255,0.8)", borderColor: RAI.line, color: RAI.ink }}>
                    <back.icon className="w-4 h-4" /> {back.label}
                  </button>
                  <button type="button" onClick={() => navigate(nextLesson ? `/student/ct/${nextLesson.id}` : "/student/roadmap")}
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white"
                    style={{ background: RAI.gradient, boxShadow: "0 12px 24px -14px rgba(91,110,232,0.95)" }}>
                    {nextLesson ? `Next lesson: ${nextLesson.title}` : "Back to roadmap"} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="font-display text-lg font-extrabold mt-7 mb-3 px-1" style={{ color: RAI.ink }}>Your answers</h3>
              <ol className="flex flex-col gap-3">
                {questions.map((qq, i) => {
                  const right = chosen[i] === qq.answer;
                  return (
                    <motion.li key={qq.index} className="rounded-2xl border p-4" style={{ ...panel, boxShadow: "none" }}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                      <div className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: right ? "#22c55e" : "#ef4444" }}>
                          {right ? <Check className="w-4 h-4 text-white" /> : <X className="w-4 h-4 text-white" />}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold" style={{ color: RAI.ink }}>{i + 1}. {qq.question}</p>
                          {!right && <p className="text-sm mt-1" style={{ color: "#b91c1c" }}>You chose: {chosen[i] ?? "—"}</p>}
                          <p className="text-sm mt-1" style={{ color: "#15803d" }}>Answer: {qq.answer}</p>
                          <p className="text-sm mt-1" style={{ color: RAI.inkSoft }}>{qq.why}</p>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </ol>
            </motion.section>
          )}
        </AnimatePresence>

        {voice.caption && phase !== "intro" && voice.enabled && (
          <p className="sr-only" aria-live="polite">{voice.caption}</p>
        )}
      </main>
      <AskRai lesson={`${lesson.title}: Quiz (Grade ${lesson.grade}, ${lesson.unit})`} topicCode={lesson.id}
        screen={() => "On the Quiz page.\n" + pageText(document.querySelector("main"))} />
    </div>
  );
}
