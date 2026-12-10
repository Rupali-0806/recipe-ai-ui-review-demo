// MathLab problem sets live in the database with their lesson (see
// features/generated/registry): the built-in lessons' sets were loaded there
// from the original data unchanged, and generated topics carry their own.
import type { MathLabSet } from "../types";
import { TOPIC_META } from "@/features/catalog/store";
import { loadTopic, topicEntry } from "@/features/generated/registry";

/** Whether a lesson has a MathLab (the 9 original lessons, G5.1 …, don't). */
export function hasMathLab(lessonId: string) {
  const meta = TOPIC_META.get(lessonId);
  if (meta) return meta.has_mathlab;
  return !!topicEntry(lessonId)?.mathlab;
}

export async function loadMathLab(lessonId: string): Promise<MathLabSet | null> {
  return (await loadTopic(lessonId)).mathlab;
}
