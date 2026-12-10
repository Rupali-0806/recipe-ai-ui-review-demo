// A student's progress lives on the server, so it follows them to any device
// (a school computer, a phone, a cleared browser). It is loaded once after
// sign-in, before any page renders (see ProtectedRoute), and:
//  - fills in this device's MathLab and quiz records from the server, and
//  - is merged into every "how far am I" read (lessons, experiments, guides),
// so a student never sees work they've done elsewhere as not started.
// The on-device copies stay as an instant cache; the server only moves forward.
import { useEffect, useState } from "react";
import {
  getMyActivities, getMyCtProgress, reportActivity,
  type ActivityKind, type ActivityRow, type MyCtProgressRow,
} from "@/api/portal";
import { readMathLab, writeMathLab } from "@/features/mathlab/store";
import { readQuizRecord, writeQuizRecord } from "@/features/ct-quiz/store";

export type Status = "not_started" | "in_progress" | "completed";
const RANK: Record<Status, number> = { not_started: 0, in_progress: 1, completed: 2 };
export const furthest = (a: Status, b: Status): Status => (RANK[a] >= RANK[b] ? a : b);

const lessons = new Map<string, MyCtProgressRow>();
const activities = new Map<string, ActivityRow>();
const akey = (kind: ActivityKind, id: string) => `${kind}:${id}`;

let loadedFor: string | null = null;
let readyFor: string | null = null;
let pending: Promise<void> | null = null;

/** Load this student's progress from the server and bring this device's copies up to date. */
export function loadProgress(owner: string): Promise<void> {
  if (loadedFor === owner && pending) return pending;
  loadedFor = owner;
  pending = Promise.all([getMyCtProgress(), getMyActivities()]).then(([ct, acts]) => {
    lessons.clear();
    activities.clear();
    for (const r of ct) {
      lessons.set(r.capsule_id, r);
      // MathLab: solved and revealed problems from any device.
      const local = readMathLab(owner, r.capsule_id);
      const solved = [...new Set([...local.solved, ...(r.mathlab_solved_ids ?? [])])];
      const revealed = [...new Set([...local.revealed, ...(r.mathlab_revealed_ids ?? [])])];
      if (solved.length !== local.solved.length || revealed.length !== local.revealed.length) writeMathLab(owner, r.capsule_id, { solved, revealed });
      // Quiz: attempts and best score from any device.
      const q = readQuizRecord(owner, r.capsule_id);
      if (r.quiz_attempts > (q?.attempts ?? 0) && r.quiz_total) {
        writeQuizRecord(owner, r.capsule_id, {
          attempts: r.quiz_attempts, best: Math.max(q?.best ?? 0, r.quiz_best_score ?? 0),
          last: r.quiz_last_score ?? 0, total: r.quiz_total,
        });
      }
    }
    for (const a of acts) activities.set(akey(a.kind, a.item_id), a);
    readyFor = owner;
  });
  pending.catch(() => { pending = null; loadedFor = null; });
  return pending;
}

/** A lesson's full row as the server has it. */
export const serverLessonRow = (id: string): MyCtProgressRow | undefined => lessons.get(id);

/** Note what was just saved for a lesson, so it isn't sent again. */
export function patchLessonRow(id: string, patch: Partial<MyCtProgressRow>) {
  const row = lessons.get(id) ?? ({ capsule_id: id, lesson_status: "not_started", mathlab_solved_ids: [], mathlab_revealed_ids: [], quiz_attempts: 0 } as unknown as MyCtProgressRow);
  lessons.set(id, { ...row, ...patch });
}

/** A lesson's status as the server has it. */
export const serverLessonStatus = (id: string): Status => lessons.get(id)?.lesson_status ?? "not_started";

/** An experiment's or guide's status as the server has it. */
export const serverActivity = (kind: ActivityKind, id: string): ActivityRow | undefined => activities.get(akey(kind, id));
export const serverActivityStatus = (kind: ActivityKind, id: string): Status => serverActivity(kind, id)?.status ?? "not_started";

/** Save an experiment's or guide's progress on the server (only if it's further than what the server has). */
export function saveActivity(kind: ActivityKind, id: string, status: "in_progress" | "completed", score?: number, total?: number) {
  const known = activities.get(akey(kind, id));
  const better = RANK[status] > RANK[known?.status ?? "not_started"] || (score != null && score > (known?.score ?? -1));
  if (!better) return Promise.resolve();
  return reportActivity({ kind, item_id: id, status, score, total })
    .then((row) => { activities.set(akey(kind, id), row); })
    .catch(() => null);
}

/** True once this student's progress has loaded (or failed to, so the app still renders). */
export function useProgress(owner: string | null) {
  const [ready, setReady] = useState(!owner || readyFor === owner);
  useEffect(() => {
    if (!owner) { setReady(true); return; }
    let live = true;
    loadProgress(owner).catch(() => null).finally(() => live && setReady(true));
    return () => { live = false; };
  }, [owner]);
  return ready;
}
