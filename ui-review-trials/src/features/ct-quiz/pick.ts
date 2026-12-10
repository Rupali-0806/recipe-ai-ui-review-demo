// Which 5 questions a student gets, and in what option order. The choice is
// a stable hash of (student, lesson): the same student always meets the same
// 5 questions for a lesson (so a retake is a fair second try), while
// classmates get different mixes — 3 of the 7 skill questions plus 2 of the
// 3 concept checks. Options are reshuffled on every attempt so a retake
// tests the idea, not the remembered position.
import type { QuizItem } from "./types";

export const QUIZ_LENGTH = 5;

function hash(seed: string): number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Deterministic Fisher–Yates driven by a seed string. */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = hash(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type QuizQuestion = {
  /** Index into the lesson's 10-question bank (0-based). */
  index: number;
  kind: "skill" | "concept";
  question: string;
  options: string[];
  answer: string;
  why: string;
};

export function pickQuiz(bank: QuizItem[], studentId: string, lessonId: string, attempt: number): QuizQuestion[] {
  const skills = seededShuffle([0, 1, 2, 3, 4, 5, 6].filter((i) => i < bank.length), `${studentId}:${lessonId}:skills`).slice(0, 3);
  const concepts = seededShuffle([7, 8, 9].filter((i) => i < bank.length), `${studentId}:${lessonId}:concepts`).slice(0, 2);
  return [...skills.sort((a, b) => a - b), ...concepts.sort((a, b) => a - b)].map((index) => {
    const item = bank[index];
    return {
      index,
      kind: index < 7 ? "skill" : "concept",
      question: item.q,
      options: seededShuffle([item.a, ...item.d], `${studentId}:${lessonId}:${index}:${attempt}`),
      answer: item.a,
      why: item.why,
    };
  });
}
