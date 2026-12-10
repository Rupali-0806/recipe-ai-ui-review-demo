// The lesson catalog, from the database (GET /modules/catalog): every module and
// its published topics — the built-in Computational Thinking lessons and AI
// Explorer experiments as well as topics the super admin added. Loaded once
// after sign-in (see ProtectedRoute); it fills the lists the rest of the app
// reads synchronously (CT_LESSONS, AI_EXPLORER_MODULES) so their callers stay
// as they were when those lists were hard-coded.
import { useEffect, useState } from "react";
import { catalogModules } from "@/api/portal";
import { CT_LESSONS, CT_LESSON_BY_ID } from "@/features/ct/catalog";
import { AI_EXPLORER_MODULES } from "@/features/ai-guide/modules";

export type TopicMeta = {
  code: string; title: string; grade: number | null; unit: string | null; builtin: boolean;
  has_mathlab: boolean; has_quiz: boolean; kind: "class" | "number" | null; type: "C" | "R" | null;
  practiceTopics: string[] | null; module: string;
};

/** Every published topic by code. */
export const TOPIC_META = new Map<string, TopicMeta>();

let loaded = false;
let failed = false;
let pending: Promise<void> | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());

export function loadCatalog(): Promise<void> {
  if (!pending) {
    pending = catalogModules().then((mods) => {
      TOPIC_META.clear();
      CT_LESSONS.length = 0;
      AI_EXPLORER_MODULES.length = 0;
      for (const k of Object.keys(CT_LESSON_BY_ID)) delete CT_LESSON_BY_ID[k];
      for (const m of mods) {
        for (const t of m.topics) {
          TOPIC_META.set(t.code, { ...t, module: m.key });
          if (m.key === "ct") {
            const lesson = {
              id: t.code, grade: t.grade ?? 0, unit: t.unit ?? m.title, title: t.title,
              ...(t.practiceTopics ? { practiceTopics: t.practiceTopics } : {}),
              ...(t.builtin ? {} : { module: m.title }),
            };
            CT_LESSONS.push(lesson);
            CT_LESSON_BY_ID[t.code] = lesson;
          }
          if (m.key === "ai_explorer") AI_EXPLORER_MODULES.push({ id: t.code, title: t.title, type: t.type ?? "C", grade: t.grade ?? 0 });
        }
      }
      loaded = true;
      failed = false;
      changed();
    });
    pending.catch(() => { pending = null; failed = true; changed(); });
  }
  return pending;
}

/** Whether the catalog failed to load, a way to try again, and a number that changes
 *  whenever the catalog does (so pages holding lesson lists can refresh them). */
export function useCatalogStatus() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const on = () => setVersion((v) => v + 1);
    listeners.add(on);
    return () => { listeners.delete(on); };
  }, []);
  return { failed: failed && !loaded, version, retry: () => loadCatalog().catch(() => null) };
}

/** True once the catalog is loaded (or failed to load, so the app still renders). */
export function useCatalog(enabled: boolean) {
  const [ready, setReady] = useState(loaded);
  useEffect(() => {
    if (!enabled || loaded) { setReady(loaded); return; }
    let live = true;
    loadCatalog().catch(() => null).finally(() => live && setReady(true));
    return () => { live = false; };
  }, [enabled]);
  return ready;
}
