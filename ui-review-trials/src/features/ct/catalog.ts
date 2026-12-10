import { generatedEntry } from "@/features/generated/registry";

// The Computational Thinking lessons — the 63 built-in ones (grades 5–8) and any
// the super admin added — in curriculum order. They live in the database; this
// list is filled from the lesson catalog after sign-in (features/catalog/store),
// so the student pages and the teacher/parent/admin progress views, which only
// know lessons by id, can look them up synchronously.
export type CTLesson = {
  id: string; grade: number; unit: string; title: string; practiceTopics?: string[];
  /** The module a generated topic belongs to (built-in lessons are Computational Thinking). */
  module?: string;
};

export const CT_LESSONS: CTLesson[] = [];

export const CT_LESSON_BY_ID: Record<string, CTLesson> = {};

/** Lessons grouped by grade and unit, in curriculum order. */
export function ctUnits(): { key: string; grade: number; unit: string; lessons: CTLesson[] }[] {
  const out: { key: string; grade: number; unit: string; lessons: CTLesson[] }[] = [];
  for (const l of CT_LESSONS) {
    const key = `G${l.grade} · ${l.unit}`;
    let g = out.find((u) => u.key === key);
    if (!g) { g = { key, grade: l.grade, unit: l.unit, lessons: [] }; out.push(g); }
    g.lessons.push(l);
  }
  return out.sort((a, b) => a.grade - b.grade);
}

/** A built-in lesson, or a generated topic that has already been loaded (see features/generated). */
export function findLesson(id: string): CTLesson | undefined {
  return CT_LESSONS.find((l) => l.id === id) ?? generatedEntry(id)?.lesson ?? undefined;
}
