// How far a student is through each AI Explorer experiment (on this device),
// for the roadmap's status lights: started once they run a trial, completed
// once they've made their prediction and seen the real answer. Status only
// ever moves forward. Each grade flow (gradeLesson.ts) has its own status, apart
// from the experiment played on its own.
export type ExperimentStatus = "not_started" | "in_progress" | "completed";

const key = (owner: string, id: string, grade = 0) => (grade ? `rai:ai:${owner}:g${grade}:${id}` : `rai:ai:${owner}:${id}`);
const RANK: Record<ExperimentStatus, number> = { not_started: 0, in_progress: 1, completed: 2 };

export function experimentStatus(owner: string, id: string, grade = 0): ExperimentStatus {
  try {
    const v = localStorage.getItem(key(owner, id, grade));
    return v === "in_progress" || v === "completed" ? v : "not_started";
  } catch {
    return "not_started";
  }
}

export function markExperiment(owner: string, id: string, status: ExperimentStatus, grade = 0) {
  if (RANK[status] <= RANK[experimentStatus(owner, id, grade)]) return;
  try { localStorage.setItem(key(owner, id, grade), status); } catch { /* private mode */ }
}

// The grade the student is learning AI Explorer at (0 = the experiments on their own), picked on the roadmap.
const gradeKey = (owner: string) => `rai:ai:${owner}:grade`;

export function explorerGrade(owner: string): number {
  try {
    const g = Number(localStorage.getItem(gradeKey(owner)));
    return g >= 6 && g <= 10 ? g : 0;
  } catch {
    return 0;
  }
}

export function setExplorerGrade(owner: string, grade: number) {
  try { localStorage.setItem(gradeKey(owner), String(grade)); } catch { /* private mode */ }
}
