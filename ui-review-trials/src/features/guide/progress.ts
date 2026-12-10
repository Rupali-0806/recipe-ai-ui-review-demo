// Whether a student has watched a module's "Start here" guide, so the home page
// can show it as done. Saved on the server with the warm-up quiz score (so it
// follows the student to any device), with a copy on this device.
import { saveActivity, serverActivityStatus } from "@/features/progress/server";

const PREFIX = "rai:guide:";
const key = (owner: string, moduleKey: string) => `${PREFIX}${owner}:${moduleKey}`;

type LocalGuide = { done: boolean; score?: number; total?: number };

function readLocal(owner: string, moduleKey: string): LocalGuide | null {
  try { return JSON.parse(localStorage.getItem(key(owner, moduleKey)) ?? "null"); } catch { return null; }
}

export function guideDone(owner: string, moduleKey: string): boolean {
  return !!readLocal(owner, moduleKey)?.done || serverActivityStatus("guide", moduleKey) === "completed";
}

export function markGuideDone(owner: string, moduleKey: string, score: number, total: number) {
  try { localStorage.setItem(key(owner, moduleKey), JSON.stringify({ done: true, score, total, at: Date.now() })); } catch { /* private mode */ }
  void saveActivity("guide", moduleKey, "completed", score, total);
}

type DoneGuide = { moduleKey: string; score?: number; total?: number };

/** Guides this device has marked done, with their scores (to bring the server up to date). */
export function localGuides(owner: string): DoneGuide[] {
  const pre = `${PREFIX}${owner}:`;
  try {
    const out: DoneGuide[] = [];
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(pre)) continue;
      const moduleKey = k.slice(pre.length);
      const g = readLocal(owner, moduleKey);
      if (g?.done) out.push({ moduleKey, score: g.score, total: g.total });
    }
    return out;
  } catch {
    return [];
  }
}
