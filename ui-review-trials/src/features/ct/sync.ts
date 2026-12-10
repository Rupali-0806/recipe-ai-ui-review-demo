// Progress made on this device before it was saved to the server (lessons
// the player recorded locally, AI Explorer experiments, module guides), or
// while offline, is sent up here so it's never lost and teachers and parents
// see it too. The server only ever moves progress forward.
import { reportLessonProgress, reportMathLabProgress, reportQuizResult } from "@/api/portal";
import { readMathLab } from "@/features/mathlab/store";
import { readQuizRecord } from "@/features/ct-quiz/store";
import { CT_LESSONS } from "@/features/ct/catalog";
import { localLessonProgress } from "@/pages/student/CTLessonPage";
import { localExperimentIds, localExperimentStatus } from "@/features/ai-guide/progress";
import { localGuides } from "@/features/guide/progress";
import { furthest as furthestStatus, patchLessonRow, saveActivity, serverActivity, serverLessonRow, serverLessonStatus, type Status } from "@/features/progress/server";

const RANK = { not_started: 0, in_progress: 1, completed: 2 } as const;

export type LessonStatus = Status;

/** The further-along of two statuses (this device's and the server's). */
export const furthest = (a: LessonStatus, b: LessonStatus | undefined): LessonStatus => furthestStatus(a, b ?? "not_started");

/** Brings the server up to date and returns each lesson's status as the server now has it. */
export async function syncLessonProgress(owner: string): Promise<Map<string, LessonStatus>> {
  for (const l of CT_LESSONS) {
    const local = localLessonProgress(owner, l.id);
    if (local !== "not_started" && RANK[local] > RANK[serverLessonStatus(l.id)]) {
      if (await reportLessonProgress(l.id, local).catch(() => null)) patchLessonRow(l.id, { lesson_status: local });
    }
    const row = serverLessonRow(l.id);
    // MathLab problems solved here that never reached the server.
    const ml = readMathLab(owner, l.id);
    const known = new Set(row?.mathlab_solved_ids ?? []);
    const seen = new Set(row?.mathlab_revealed_ids ?? []);
    if (ml.solved.some((s) => !known.has(s)) || ml.revealed.some((s) => !seen.has(s))) {
      if (await reportMathLabProgress(l.id, ml.solved, ml.revealed, row?.mathlab_total ?? 0).catch(() => null)) {
        patchLessonRow(l.id, { mathlab_solved_ids: [...new Set([...known, ...ml.solved])], mathlab_revealed_ids: [...new Set([...seen, ...ml.revealed])] });
      }
    }
    // A quiz taken here whose result never reached the server (e.g. offline): save the best score.
    const q = readQuizRecord(owner, l.id);
    if (q && q.attempts > 0 && !(row?.quiz_attempts)) {
      if (await reportQuizResult({ capsule_id: l.id, score: q.best, total: q.total, answers: [] }).catch(() => null)) {
        patchLessonRow(l.id, { quiz_attempts: 1, quiz_best_score: q.best, quiz_total: q.total });
      }
    }
  }
  for (const id of localExperimentIds(owner)) {
    const local = localExperimentStatus(owner, id);
    if (local !== "not_started") await saveActivity("experiment", id, local);
  }
  for (const g of localGuides(owner)) {
    const known = serverActivity("guide", g.moduleKey);
    if (known?.status !== "completed" || (g.score != null && g.score > (known.score ?? -1))) {
      await saveActivity("guide", g.moduleKey, "completed", g.score, g.total);
    }
  }
  return new Map(CT_LESSONS.map((l) => [l.id, serverLessonStatus(l.id)]));
}
