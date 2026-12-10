// Where the student is inside their next lesson, for the "next step" card on
// every look's home: which of its steps (watch, MathLab, quiz) are finished,
// which comes next, and where the one button should go.
//
// It uses the further-along of this device's progress and the server's
// (/ct/progress/me), so work done on another computer — a school laptop, a
// tablet at home — is ticked off here too. If the server can't be reached,
// this device's progress still works on its own.
import { useEffect, useState } from "react";
import { FlaskConical, ListChecks, Play, Sparkles, type LucideIcon } from "lucide-react";
import { getMyCtProgress, type CtProgressRow } from "@/api/portal";
import { resolveStudentId } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { readQuizRecord } from "@/features/ct-quiz/store";
import { hasMathLab, loadMathLab } from "@/features/mathlab/data";
import { readMathLab } from "@/features/mathlab/store";
import type { NextUp } from "./useHomeData";

export type StepKey = "watch" | "lab" | "quiz" | "done";

/** The server's progress row for one lesson (refetched each time Home opens). */
function useServerRow(lessonId: string | null, isStudent: boolean) {
  const [row, setRow] = useState<CtProgressRow | null>(null);
  useEffect(() => {
    setRow(null);
    if (!lessonId || !isStudent) return;
    let live = true;
    getMyCtProgress().then((rows) => live && setRow(rows.find((r) => r.capsule_id === lessonId) ?? null)).catch(() => null);
    return () => { live = false; };
  }, [lessonId, isStudent]);
  return row;
}

/** Where the student is inside a lesson: which of its steps are finished, and which is next. */
export function useLessonSteps(next: NextUp | null) {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const lesson = next?.kind === "lesson" ? next : null;
  const lab = !!lesson && hasMathLab(lesson.id);
  const server = useServerRow(lesson?.id ?? null, user?.role === "student");
  const [labTotal, setLabTotal] = useState<number | null>(null);
  useEffect(() => {
    setLabTotal(null);
    if (!lesson || !lab) return;
    let live = true;
    loadMathLab(lesson.id).then((s) => live && setLabTotal(s?.problems.length ?? 0)).catch(() => null);
    return () => { live = false; };
  }, [lesson?.id, lab]);
  if (!lesson) return null;

  const total = labTotal || server?.mathlab_total || null;
  const solved = Math.max(readMathLab(sid, lesson.id).solved.length, server?.mathlab_solved ?? 0);
  const quizDone = readQuizRecord(sid, lesson.id) !== null || server?.quiz_best_score != null;
  const watched = server?.lesson_status === "completed" || (lesson.resume && (solved > 0 || quizDone));
  const labDone = lab && total !== null && total > 0 && solved >= total;
  const now: StepKey = !watched ? "watch" : lab && !labDone ? "lab" : !quizDone ? "quiz" : "done";
  return { lab, watched, labDone, quizDone, solved, labTotal: total, now };
}

export type LessonSteps = ReturnType<typeof useLessonSteps>;

/** The one button: the step that is next. */
export function nextStepAction(next: NextUp, steps: LessonSteps): { label: string; to: string; icon: LucideIcon } {
  if (!steps) return { label: next.resume ? "Keep going" : "Start", to: next.to, icon: Sparkles };
  if (steps.now === "watch") return { label: next.resume ? "Keep watching" : "Start the lesson", to: next.to, icon: Play };
  if (steps.now === "lab") return { label: "Open MathLab", to: `${next.to}/mathlab`, icon: FlaskConical };
  if (steps.now === "quiz") return { label: "Take the quiz", to: `${next.to}/quiz`, icon: ListChecks };
  return { label: "Watch again", to: next.to, icon: Play };
}
