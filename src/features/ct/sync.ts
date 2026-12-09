// Lesson progress has always been saved on the student's device by the
// lesson player. This brings the server up to date with it (the server only
// ever moves progress forward), so teachers and parents also see lessons a
// student finished before progress was reported, or while offline.
import { getMyCtProgress, reportLessonProgress } from "@/api/portal";
import { CT_LESSONS } from "@/features/ct/catalog";
import { ctLessonProgress } from "@/pages/student/CTCapsuleActivity";

const RANK = { not_started: 0, in_progress: 1, completed: 2 } as const;

export async function syncLessonProgress(owner: string) {
  const server = await getMyCtProgress();
  const known = new Map(server.map((r) => [r.capsule_id, r.lesson_status]));
  for (const l of CT_LESSONS) {
    const local = ctLessonProgress(owner, l.id);
    if (local !== "not_started" && RANK[local] > RANK[known.get(l.id) ?? "not_started"]) {
      await reportLessonProgress(l.id, local).catch(() => null);
    }
  }
}
