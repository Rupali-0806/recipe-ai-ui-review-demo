// The student's quiz record per lesson, kept on this device (like MathLab
// progress) so the lesson header and quiz intro can show it instantly; every
// submission is also reported to the server for teachers and parents.
export type QuizRecord = { attempts: number; best: number; last: number; total: number };

const key = (owner: string, lessonId: string) => `ctquiz:v1:${owner}:${lessonId}`;

export function readQuizRecord(owner: string, lessonId: string): QuizRecord | null {
  try {
    const raw = JSON.parse(localStorage.getItem(key(owner, lessonId)) ?? "null");
    if (raw && typeof raw.attempts === "number") return raw as QuizRecord;
  } catch {
    /* storage unavailable or corrupt */
  }
  return null;
}

/** Replace this device's record (used to restore it from the server). */
export function writeQuizRecord(owner: string, lessonId: string, record: QuizRecord) {
  try { localStorage.setItem(key(owner, lessonId), JSON.stringify(record)); } catch { /* storage unavailable */ }
}

export function recordQuizAttempt(owner: string, lessonId: string, score: number, total: number): QuizRecord {
  const prev = readQuizRecord(owner, lessonId);
  const next: QuizRecord = { attempts: (prev?.attempts ?? 0) + 1, best: Math.max(prev?.best ?? 0, score), last: score, total };
  try {
    localStorage.setItem(key(owner, lessonId), JSON.stringify(next));
  } catch {
    /* storage unavailable: the server still has it */
  }
  return next;
}
