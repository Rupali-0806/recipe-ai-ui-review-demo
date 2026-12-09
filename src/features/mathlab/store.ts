// MathLab progress, per student and lesson, kept on this device like the
// lesson player's own progress (see ctLessonProgress in CTCapsuleActivity).
export type MathLabProgress = {
  /** Problem ids solved (all boxes correct on Check). */
  solved: string[];
  /** Problem ids where the full solution was revealed before solving. */
  revealed: string[];
};

const key = (owner: string, lessonId: string) => `mathlab:v1:${owner}:${lessonId}`;

export function readMathLab(owner: string, lessonId: string): MathLabProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(key(owner, lessonId)) ?? "null");
    if (raw && Array.isArray(raw.solved)) return { solved: raw.solved, revealed: raw.revealed ?? [] };
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return { solved: [], revealed: [] };
}

export function writeMathLab(owner: string, lessonId: string, progress: MathLabProgress) {
  try {
    localStorage.setItem(key(owner, lessonId), JSON.stringify(progress));
  } catch {
    /* storage unavailable: progress lives in memory only */
  }
}
