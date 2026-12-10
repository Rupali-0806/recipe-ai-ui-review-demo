// MathLab — the computational-graph practice that comes after each of the
// 54 chapter lessons (route /student/ct/:capsuleId/mathlab). It holds that
// lesson's seven word problems (W1–W7) from the Maths capsule question
// bank, in order; each is solved by dragging values, operations and the
// final answer into its graph (see features/mathlab/GraphBoard). The
// lesson's end screen hands off here ("Continue to MathLab"); when the
// graphs are done, MathLab hands off to the lesson's quiz. The shared header
// shows the Lesson → MathLab → Quiz path. Solved problems are saved on this
// device and reported to the server so teachers and parents can follow along.
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, FlaskConical, ListChecks, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { reportMathLabProgress } from "@/api/portal";
import { useAuth } from "@/context/AuthContext";
import { fireQuizConfetti } from "@/components/ui/ConfettiBurst";
import { PageBackdrop } from "@/components/ui/PageBackdrop";
import { Ring } from "@/components/rai/ui";
import { ChartView } from "@/features/mathlab/Charts";
import { GraphBoard } from "@/features/mathlab/GraphBoard";
import { hasMathLab, loadMathLab } from "@/features/mathlab/data";
import { readMathLab, writeMathLab, type MathLabProgress } from "@/features/mathlab/store";
import { ML } from "@/features/mathlab/palette";
import type { MathLabSet } from "@/features/mathlab/types";
import { CTLessonHeader, LessonLoading, LessonNotFound } from "@/pages/student/CTLessonPage";
import { AskRio, pageText } from "@/features/doubts/AskRio";
import { findLesson } from "@/features/ct/catalog";
import { useGenerated } from "@/features/generated/registry";
import { AGENT } from "@/features/agent/agent";
import { useNewLook, useUiTheme } from "@/theme/UiTheme";
import { FinishBanner, MathLabBar, MathLabMessage, MathLabNav, ProblemCard } from "@/pages/student/junior/JuniorMathLab";
import { KidsFinish, KidsMathLabHeader, KidsMathLabMessage, KidsMathLabNav, KidsProblemCard } from "@/pages/student/kids/KidsMathLab";

const INK = ML.ink;
const ACCENT = ML.blue;
const glassPanel = {
  background: "rgba(255,255,255,0.55)", borderColor: "rgba(255,255,255,0.8)",
  backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)",
  boxShadow: "0 24px 60px -28px rgba(35,40,80,0.4)",
} as const;

export function CTMathLab() {
  const { capsuleId = "" } = useParams<{ capsuleId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const gen = useGenerated(capsuleId);
  const lesson = findLesson(capsuleId);
  const junior = useNewLook();
  // Grades 5–6 use the problem-trail MathLab page; middle and senior share the other one.
  const look = useUiTheme().kind;
  const kids = look === "junior";

  const [set, setSet] = useState<MathLabSet | null | undefined>(undefined);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState<MathLabProgress>(() => readMathLab(sid, capsuleId));

  useEffect(() => {
    setSet(undefined);
    setIndex(0);
    setProgress(readMathLab(sid, capsuleId));
    if (!hasMathLab(capsuleId)) { setSet(null); return; }
    let live = true;
    loadMathLab(capsuleId).then((s) => {
      if (!live) return;
      setSet(s);
      // Resume at the first unsolved problem.
      const p = readMathLab(sid, capsuleId);
      const first = s?.problems.findIndex((q) => !p.solved.includes(q.id)) ?? 0;
      setIndex(first < 0 ? 0 : first);
      // Bring the server up to date with anything solved on this device earlier.
      if (s && user?.role === "student" && (p.solved.length || p.revealed.length)) {
        reportMathLabProgress(capsuleId, p.solved, p.revealed, s.problems.length).catch(() => null);
      }
    }).catch(() => live && setSet(null));
    return () => { live = false; };
  }, [capsuleId, sid, user?.role, gen.entry]);

  const setOps = useMemo(() => new Set(set?.problems.flatMap((p) => p.steps.map((s) => s.op)) ?? []), [set]);

  const save = (next: MathLabProgress) => {
    setProgress(next);
    writeMathLab(sid, capsuleId, next);
    if (set && user?.role === "student") reportMathLabProgress(capsuleId, next.solved, next.revealed, set.problems.length).catch(() => null);
  };

  if (gen.loading || gen.error) return <LessonLoading error={gen.error} />;
  if (!lesson) return <LessonNotFound />;

  const problem = set?.problems[index];
  const solvedCount = set ? set.problems.filter((p) => progress.solved.includes(p.id)).length : 0;
  const total = set?.problems.length ?? 0;
  const allSolved = !!set && solvedCount === total;
  const goQuiz = () => navigate(`/student/ct/${lesson.id}/quiz`);
  const askRio = (inline: boolean) => (
    <AskRio inline={inline} lesson={`${lesson.title}: MathLab (Grade ${lesson.grade}, ${lesson.unit})`} topicCode={lesson.id}
      screen={() => "On the MathLab page.\n" + pageText(document.querySelector("main"))} />
  );
  const board = problem && set && (
    <GraphBoard
      key={`${set.capsuleId}:${problem.id}`}
      problem={problem}
      appVoice
      seed={`${set.capsuleId}:${problem.id}`}
      setOps={setOps}
      solved={progress.solved.includes(problem.id)}
      onSolved={() => {
        save({ ...progress, solved: [...new Set([...progress.solved, problem.id])] });
        fireQuizConfetti();
      }}
      onRevealed={() => save({ ...progress, revealed: [...new Set([...progress.revealed, problem.id])] })}
      problemPanel={kids ? <KidsProblemCard problem={problem} index={index} total={total} /> : <ProblemCard problem={problem} index={index} total={total} />}
    />
  );

  // Grades 5–6: the problem trail on top, problem card beside the board, a bar fixed to the bottom.
  if (kids) return (
    <div className="relative min-h-screen font-kidbody">
      <PageBackdrop />
      <CTLessonHeader lesson={lesson} mode="mathlab" stepDone={allSolved} extra={askRio(true)} />
      <main className="relative z-10 mx-auto w-full max-w-[1320px] px-4 pb-32 sm:px-6">
        <KidsMathLabHeader set={set} index={index} solved={progress.solved} onPick={setIndex} />
        {set === undefined && <KidsMathLabMessage>Getting MathLab ready…</KidsMathLabMessage>}
        {set === null && (
          <KidsMathLabMessage>
            <p>This lesson doesn’t have a MathLab — go straight to its quiz.</p>
            <button type="button" onClick={goQuiz} className="k-btn mt-4"><ListChecks className="h-5 w-5" /> Take the quiz</button>
          </KidsMathLabMessage>
        )}
        {allSolved && <KidsFinish total={total} onQuiz={goQuiz} />}
        {board && <motion.div key={problem!.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>{board}</motion.div>}
      </main>
      {set && <KidsMathLabNav index={index} total={total} allSolved={allSolved} onPrev={() => setIndex((i) => i - 1)} onNext={() => setIndex((i) => i + 1)} onQuiz={goQuiz} />}
    </div>
  );

  // The middle and senior looks: MathLab bar with a step track, problem card beside the board, chunky navigation.
  if (junior) return (
    <div className="relative min-h-screen font-kidbody">
      <PageBackdrop />
      <CTLessonHeader lesson={lesson} mode="mathlab" stepDone={allSolved} extra={askRio(true)} />
      <main className="relative z-10 mx-auto w-full max-w-[1320px] px-4 pb-16 sm:px-5">
        <MathLabBar set={set} index={index} solved={progress.solved} onPick={setIndex} />
        {set === undefined && <MathLabMessage>Getting MathLab ready…</MathLabMessage>}
        {set === null && (
          <MathLabMessage>
            <p>This lesson doesn’t have a MathLab — go straight to its quiz.</p>
            <button type="button" onClick={goQuiz} className="k-btn mt-4"><ListChecks className="h-5 w-5" /> Take the quiz</button>
          </MathLabMessage>
        )}
        {allSolved && <FinishBanner total={total} onQuiz={goQuiz} />}
        {board && <motion.div key={problem!.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>{board}</motion.div>}
        {set && <MathLabNav index={index} total={total} allSolved={allSolved} onPrev={() => setIndex((i) => i - 1)} onNext={() => setIndex((i) => i + 1)} onQuiz={goQuiz} />}
      </main>
    </div>
  );

  return (
    <div className="relative min-h-screen">
      <div className="fixed inset-0"><PageBackdrop /></div>
      <CTLessonHeader lesson={lesson} mode="mathlab" stepDone={allSolved} />

      <main className="relative z-10 mx-auto w-full max-w-[1180px] px-4 pb-12">
        {/* Hero: what MathLab is, how far along, and the problem picker */}
        <motion.section className="rounded-[28px] border px-5 py-4 sm:px-6 mb-4 flex flex-wrap items-center gap-4" style={glassPanel}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <span className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: ML.gradientViolet, boxShadow: "0 14px 26px -14px rgba(91,110,232,0.95)" }}>
            <FlaskConical className="w-6 h-6 text-white" />
          </span>
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="font-display text-2xl font-extrabold leading-tight" style={{ color: INK }}>MathLab</h2>
            <p className="text-sm font-semibold" style={{ color: ML.inkSoft }}>
              {AGENT.name} helps you understand each question and plan it, then you build its computational graph yourself — one box at a time.
            </p>
          </div>
          {set && (
            <div className="flex items-center gap-4 flex-wrap">
              <Ring value={solvedCount} max={total} size={56} stroke={6} color={allSolved ? "#22c55e" : ML.lavenderDeep}
                label={<span className="text-cap">{solvedCount}/{total}</span>} />
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Problems">
                {set.problems.map((p, i) => {
                  const done = progress.solved.includes(p.id);
                  const active = i === index;
                  return (
                    <button key={p.id} type="button" role="tab" aria-selected={active} onClick={() => setIndex(i)}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold border transition-all"
                      style={{
                        background: active ? ML.gradient : done ? ML.mint : "rgba(255,255,255,0.85)",
                        color: active ? "#fff" : done ? ML.mintDeep : INK,
                        borderColor: active ? "transparent" : done ? "#86efac" : ML.border,
                        boxShadow: active ? "0 10px 20px -12px rgba(91,110,232,0.95)" : undefined,
                      }}>
                      {done && <Check className="w-3 h-3" />}{p.id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.section>

        {set === undefined && (
          <div className="rounded-[28px] border p-10 text-center font-semibold" style={{ ...glassPanel, color: INK }}>Loading MathLab…</div>
        )}
        {set === null && (
          <div className="rounded-[28px] border p-10 text-center" style={{ ...glassPanel, color: INK }}>
            <p className="font-semibold">This lesson doesn’t have a MathLab — go straight to its quiz.</p>
            <button type="button" onClick={goQuiz} className="mt-3 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold text-[rgb(var(--brand-on))]" style={{ background: ML.gradient }}>
              <ListChecks className="w-4 h-4" /> Take the quiz
            </button>
          </div>
        )}

        {allSolved && (
          <motion.section className="rounded-[28px] p-[2px] mb-4" style={{ background: ML.gradientViolet }}
            initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="rounded-[26px] px-5 py-4 sm:px-6 flex flex-wrap items-center gap-4" style={{ background: "rgba(255,255,255,0.94)" }}>
              <span className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: ML.mint }}>
                <Sparkles className="w-5 h-5" style={{ color: ML.mintDeep }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-extrabold" style={{ color: INK }}>All {total} graphs built — MathLab complete!</p>
                <p className="text-sm" style={{ color: ML.inkSoft }}>Last step: a 5-question quiz picked just for you.</p>
              </div>
              <button type="button" onClick={goQuiz}
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white transition-transform hover:-translate-y-0.5"
                style={{ background: ML.gradient, boxShadow: "0 12px 24px -14px rgba(91,110,232,0.95)" }}>
                Continue to the quiz <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.section>
        )}

        {problem && set && (
          <motion.div key={problem.id} className="rounded-[28px] border p-4 sm:p-6" style={glassPanel}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <GraphBoard
              key={`${set.capsuleId}:${problem.id}`}
              problem={problem}
              appVoice
              seed={`${set.capsuleId}:${problem.id}`}
              setOps={setOps}
              solved={progress.solved.includes(problem.id)}
              onSolved={() => {
                save({ ...progress, solved: [...new Set([...progress.solved, problem.id])] });
                fireQuizConfetti();
              }}
              onRevealed={() => save({ ...progress, revealed: [...new Set([...progress.revealed, problem.id])] })}
              problemPanel={
                <section className="rounded-3xl border p-5" style={{ background: "rgba(255,255,255,0.85)", borderColor: "rgba(255,255,255,0.9)" }}>
                  {/* The question, as printed in the question bank */}
                  <p className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider mb-3"
                    style={{ background: ML.blueSoft, color: ACCENT }}>
                    Problem {problem.id} · {index + 1} of {total}
                  </p>
                  <p className="text-base sm:text-lg leading-relaxed font-semibold" style={{ color: INK }}>{problem.text}</p>
                  {problem.chart && (
                    <div className="mt-4 rounded-2xl border p-3" style={{ background: ML.surfaceSolid, borderColor: ML.border }}>
                      <ChartView chart={problem.chart} />
                    </div>
                  )}
                </section>
              }
            />
          </motion.div>
        )}

        {/* Navigation */}
        {set && (
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
            <button type="button" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold border disabled:opacity-40"
              style={{ background: "rgba(255,255,255,0.8)", borderColor: ML.border, color: INK }}>
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>
            <button type="button" onClick={goQuiz} className="text-sm font-bold underline decoration-2 underline-offset-4" style={{ color: ML.lavenderDeep }}>
              {allSolved ? "Take the quiz" : "Skip to the quiz"}
            </button>
            {index < total - 1 ? (
              <button type="button" onClick={() => setIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold text-white"
                style={{ background: ML.gradient, boxShadow: "0 12px 24px -14px rgba(91,110,232,0.95)" }}>
                Next problem <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={goQuiz}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold text-white"
                style={{ background: ML.gradient, boxShadow: "0 12px 24px -14px rgba(91,110,232,0.95)" }}>
                <ListChecks className="w-4 h-4" /> Continue to the quiz
              </button>
            )}
          </div>
        )}
      </main>
      <AskRio lesson={`${lesson.title}: MathLab (Grade ${lesson.grade}, ${lesson.unit})`} topicCode={lesson.id}
        screen={() => "On the MathLab page.\n" + pageText(document.querySelector("main"))} />
    </div>
  );
}
