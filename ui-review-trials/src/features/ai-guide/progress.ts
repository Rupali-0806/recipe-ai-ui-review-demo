// How far a student is through each AI Explorer experiment, for the home page's
// status lights: started once they run a trial, completed once they've made
// their prediction and seen the real answer. Saved on the server (so it
// follows the student to any device) with a copy on this device. Status only
// ever moves forward.
import { furthest, saveActivity, serverActivityStatus, type Status } from "@/features/progress/server";

export type ExperimentStatus = Status;

const PREFIX = "rai:ai:";
const key = (owner: string, id: string) => `${PREFIX}${owner}:${id}`;
const RANK: Record<ExperimentStatus, number> = { not_started: 0, in_progress: 1, completed: 2 };

/** This device's copy only. */
export function localExperimentStatus(owner: string, id: string): ExperimentStatus {
  try {
    const v = localStorage.getItem(key(owner, id));
    return v === "in_progress" || v === "completed" ? v : "not_started";
  } catch {
    return "not_started";
  }
}

export function experimentStatus(owner: string, id: string): ExperimentStatus {
  return furthest(localExperimentStatus(owner, id), serverActivityStatus("experiment", id));
}

export function markExperiment(owner: string, id: string, status: "in_progress" | "completed") {
  if (RANK[status] > RANK[localExperimentStatus(owner, id)]) {
    try { localStorage.setItem(key(owner, id), status); } catch { /* private mode */ }
  }
  void saveActivity("experiment", id, status);
}

/** Experiment ids this device has progress for (to bring the server up to date). */
export function localExperimentIds(owner: string): string[] {
  const pre = `${PREFIX}${owner}:`;
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length));
  } catch {
    return [];
  }
}
