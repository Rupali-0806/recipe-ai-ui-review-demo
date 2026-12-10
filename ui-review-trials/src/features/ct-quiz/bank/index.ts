// Every CT lesson's 10-question quiz bank lives in the database with its lesson
// (see features/generated/registry); pages load the lesson before asking.
import type { QuizItem } from "../types";
import { topicEntry } from "@/features/generated/registry";

export function quizFor(lessonId: string): QuizItem[] | null {
  return topicEntry(lessonId)?.quiz ?? null;
}
