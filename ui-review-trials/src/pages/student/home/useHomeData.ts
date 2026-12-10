// Everything the student home page shows, shared by the junior and senior
// homes: the CT lessons and AI Explorer experiments with their statuses (the
// further-along of this device's progress and the server's), which modules
// are locked, any extra modules the school added, each module's "Start here"
// guide, and the one item to continue with.
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { myModules, type MyModule } from "@/api/portal";
import { useAuth } from "@/context/AuthContext";
import { useMyContent } from "@/hooks/useMyContent";
import { TOPIC_META, useCatalogStatus } from "@/features/catalog/store";
import { AI_EXPLORER_MODULES } from "@/features/ai-guide/modules";
import { experimentStatus } from "@/features/ai-guide/progress";
import { furthest, syncLessonProgress, type LessonStatus } from "@/features/ct/sync";
import { guideDone } from "@/features/guide/progress";
import { CT_LESSONS, ctLessonProgress } from "@/pages/student/CTLessonPage";
import type { Status } from "@/ui/junior/kit";

export type NextUp = {
  id: string; title: string; to: string; resume: boolean;
  kind: "lesson" | "experiment"; module: string; unit?: string;
};

export function useHomeData() {
  const { user } = useAuth();
  const fromExplorer = (useLocation().state as { aiExplorer?: string } | null)?.aiExplorer;
  const sid = resolveStudentId(user);
  const mine = useMyContent();
  const catalog = useCatalogStatus();
  const [mods, setMods] = useState<MyModule[] | null>(null);
  useEffect(() => { myModules().then(setMods).catch(() => setMods([])); }, []);
  // Lesson lights use the further-along of this device's progress and the server's (a lesson opened
  // on another device, or reported by the player, still shows as started here).
  const [server, setServer] = useState<Map<string, LessonStatus>>(() => new Map());
  useEffect(() => { if (user?.role === "student") syncLessonProgress(sid).then(setServer).catch(() => null); }, [sid, user?.role]);
  const lessonStatus = (id: string): Status => furthest(ctLessonProgress(sid, id), server.get(id));
  const guideOf = (key: string) => (mods?.find((m) => m.key === key)?.guide ? { moduleKey: key, done: guideDone(sid, key) } : null);

  const capsules = useMemo(() => CT_LESSONS.map((c) => ({
    id: c.id, unit: c.unit, title: c.title, status: lessonStatus(c.id),
    code: TOPIC_META.get(c.id)?.builtin === false ? `Grade ${c.grade}` : c.id,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [sid, server, catalog.version]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const experiments = useMemo(() => AI_EXPLORER_MODULES.map((m) => ({ ...m, status: experimentStatus(sid, m.id) as Status })), [sid, catalog.version]);

  const ctLocked = mine !== null && !mine.has("ct");
  const aiLocked = mine !== null && !mine.has("ai_explorer");
  const extra = (mods ?? []).filter((m) => !m.builtin);

  // "Continue": the first lesson or experiment already started, else the first new lesson.
  const next = useMemo<NextUp | null>(() => {
    const lesson = (c: (typeof capsules)[number], resume: boolean): NextUp =>
      ({ id: c.id, title: c.title, to: `/student/ct/${c.id}`, resume, kind: "lesson", module: "Computational Thinking", unit: c.unit });
    const exp = (e: (typeof experiments)[number], resume: boolean): NextUp =>
      ({ id: e.id, title: e.title, to: `/student/ai-explorer/${e.id}`, resume, kind: "experiment", module: "AI Explorer" });
    const c = !ctLocked ? capsules.find((x) => x.status === "in_progress") : undefined;
    if (c) return lesson(c, true);
    const e = !aiLocked ? experiments.find((x) => x.status === "in_progress") : undefined;
    if (e) return exp(e, true);
    const n = !ctLocked ? capsules.find((x) => x.status === "not_started") : undefined;
    if (n) return lesson(n, false);
    const ne = !aiLocked ? experiments.find((x) => x.status === "not_started") : undefined;
    return ne ? exp(ne, false) : null;
  }, [capsules, experiments, ctLocked, aiLocked]);

  const ctDone = capsules.filter((c) => c.status === "completed").length;
  const aiDone = experiments.filter((e) => e.status === "completed").length;
  const first = (user?.full_name ?? "").trim().split(/\s+/)[0] || "explorer";

  return {
    first, fromExplorer, capsules, experiments, ctLocked, aiLocked, extra, next, ctDone, aiDone, lessonStatus, guideOf,
    /** The lesson list could not be loaded (show a Try again message instead of empty courses). */
    loadFailed: catalog.failed && capsules.length === 0 && experiments.length === 0,
    retry: catalog.retry,
    /** Lessons and experiments done / available across the unlocked modules. */
    done: (ctLocked ? 0 : ctDone) + (aiLocked ? 0 : aiDone),
    total: (ctLocked ? 0 : capsules.length) + (aiLocked ? 0 : experiments.length),
  };
}

export type HomeData = ReturnType<typeof useHomeData>;
