// Which student UI is showing, and in which colour mode.
//
// The student side has three looks, one per age group:
//   junior — grades 5–6 (about 10–12 years old): playful, chunky, character-led.
//   middle — grades 7–8 (about 12–14): bold and graphic — Plus Jakarta Sans,
//            flat colour blocks, ink outlines with hard offset shadows.
//   senior — grades 9–10 (about 14–16): a sleek study app — Inter, crisp
//            cards, a quiet mesh-and-grid background, Rio kept small.
// Each look has a light and a dark mode. A student opens in the look for their
// grade (read from their class name, e.g. "Grade 6 A" or "7B") and can switch
// look and mode from the profile menu. The choice is remembered per student on
// this device, so a shared school computer keeps each child's own setting.
//
// The provider writes data-ui / data-theme on <html>; the token sheet
// (theme/junior.css, theme/middle.css, theme/senior.css) keys every colour off those attributes. Teachers, parents
// and admins never get data-ui, so their portals are untouched; the super admin
// previewing a student page sees it in the Junior look.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getLeaderboard, resolveStudentId } from "@/api/client";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export type UiKind = "junior" | "middle" | "senior";
export type ColorMode = "light" | "dark" | "system";

type Prefs = { kind?: UiKind; mode?: ColorMode };

type UiThemeState = {
  /** The look in use, or null for non-student roles. */
  kind: UiKind | null;
  /** The mode the student picked (system follows the device). */
  mode: ColorMode;
  /** What is actually on screen. */
  dark: boolean;
  /** The look this student's grade gets by default. */
  gradeKind: UiKind;
  grade: number | null;
  setKind: (k: UiKind) => void;
  setMode: (m: ColorMode) => void;
  toggleDark: () => void;
};

const Ctx = createContext<UiThemeState | null>(null);

const key = (sid: string) => `rai:ui:v1:${sid}`;

function readPrefs(sid: string): Prefs {
  try { return JSON.parse(localStorage.getItem(key(sid)) ?? "{}") as Prefs; } catch { return {}; }
}
function writePrefs(sid: string, p: Prefs) {
  try { localStorage.setItem(key(sid), JSON.stringify(p)); } catch { /* storage blocked: the choice lasts this visit */ }
}

/** "Grade 6 A", "Class 7", "Std 8", "G5", "7B", "Year 9 Blue" → the number, if it is 1–12. */
export function gradeFromClassName(name: string | null | undefined): number | null {
  if (!name) return null;
  const m = name.match(/(?:grade|class|std|standard|year|yr|gr|g)\s*[-.:]?\s*(\d{1,2})/i) ?? name.match(/^\s*(\d{1,2})(?!\d)/);
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 12 ? n : null;
}

export const LOOKS: UiKind[] = ["junior", "middle", "senior"];

function lastKind(): UiKind | null {
  try { const l = JSON.parse(localStorage.getItem("rai:ui:last") ?? "null") as { kind?: UiKind } | null; return l?.kind && LOOKS.includes(l.kind) ? l.kind : null; } catch { return null; }
}

export const kindForGrade = (g: number | null): UiKind => (g === null || g < 7 ? "junior" : g < 9 ? "middle" : "senior");

function useSystemDark() {
  const q = "(prefers-color-scheme: dark)";
  const [dark, setDark] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setDark(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return dark;
}

export function UiThemeProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const isStudent = user?.role === "student";
  const { pathname } = useLocation();
  const preview = user?.role === "super_admin" && pathname.startsWith("/student");
  const sid = isStudent ? resolveStudentId(user) : "";
  // The saved choice is read during render (not in an effect after it), so the
  // page never paints a frame in the wrong look or mode.
  const [saved, setSaved] = useState<{ sid: string; prefs: Prefs }>({ sid: "", prefs: {} });
  const prefs = saved.sid === sid ? saved.prefs : sid ? readPrefs(sid) : {};
  const [grade, setGrade] = useState<number | null>(null);
  const [gradeKnown, setGradeKnown] = useState(false);
  const systemDark = useSystemDark();

  useEffect(() => {
    setGrade(null); setGradeKnown(false);
    if (!sid) return;
    let live = true;
    getLeaderboard(sid)
      .then((b) => { if (live) setGrade(gradeFromClassName(b.class_name)); })
      .catch(() => null)
      .finally(() => { if (live) setGradeKnown(true); });
    return () => { live = false; };
  }, [sid]);

  const gradeKind = kindForGrade(grade);
  // Until the grade arrives, a student with no saved choice keeps the look this device last showed.
  const pick = prefs.kind && LOOKS.includes(prefs.kind) ? prefs.kind : undefined;
  const kind: UiKind | null = isStudent ? pick ?? (gradeKnown ? gradeKind : lastKind() ?? gradeKind) : preview ? "junior" : null;
  const mode: ColorMode = prefs.mode ?? "light";
  // Both looks have a dark mode; staff portals (no look) stay light.
  const dark = kind !== null && (mode === "dark" || (mode === "system" && systemDark));

  const save = useCallback((p: Prefs) => {
    setSaved((cur) => {
      const next = { ...(cur.sid === sid ? cur.prefs : readPrefs(sid)), ...p };
      if (sid) writePrefs(sid, next);
      return { sid, prefs: next };
    });
  }, [sid]);

  useEffect(() => {
    // While the session is still being restored, keep what index.html painted.
    if (loading) return;
    const el = document.documentElement;
    if (kind) el.dataset.ui = kind; else delete el.dataset.ui;
    el.dataset.theme = dark ? "dark" : "light";
    el.classList.toggle("dark", dark);
    el.style.colorScheme = dark ? "dark" : "light";
    // Remember the look on this device so index.html can paint it before the next load.
    try { localStorage.setItem("rai:ui:last", JSON.stringify(kind && isStudent ? { kind, dark } : null)); } catch { /* storage blocked */ }
    const bar: Record<UiKind, [string, string]> = { junior: ["#cfe6ff", "#0d1033"], middle: ["#fbf6ec", "#17141f"], senior: ["#f6f7fb", "#090b14"] };
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", kind ? bar[kind][dark ? 1 : 0] : "#5B6EE8");
  }, [kind, dark, loading, isStudent]);

  const value = useMemo<UiThemeState>(() => ({
    kind, mode, dark, gradeKind, grade,
    setKind: (k) => save({ kind: k }),
    setMode: (m) => save({ mode: m }),
    toggleDark: () => save({ mode: dark ? "light" : "dark" }),
  }), [kind, mode, dark, gradeKind, grade, save]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUiTheme(): UiThemeState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUiTheme must be used inside UiThemeProvider");
  return v;
}

/** True while the junior look is on screen. */
export const useJunior = () => useUiTheme().kind === "junior";

/** True while the middle look (grades 7–8) is on screen. */
export const useMiddle = () => useUiTheme().kind === "middle";

/** True while the senior look is on screen. */
export const useSenior = () => useUiTheme().kind === "senior";

/** True while any rebuilt look (junior, middle or senior) is on screen. The
 *  lesson, MathLab, quiz and Ask Rio screens share one layout for every look;
 *  the token sheets give each look its own colours, type and shapes. */
export const useNewLook = () => useUiTheme().kind !== null;
