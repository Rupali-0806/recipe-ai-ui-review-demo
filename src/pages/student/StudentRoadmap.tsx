import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, Boxes, ChevronDown, ChevronLeft, ChevronRight, FlaskConical, Lock, LogOut, Sun, User as UserIcon } from "lucide-react";
import {
  isValidElement, useEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { useMyContent } from "@/hooks/useMyContent";
import { useAuth } from "@/context/AuthContext";
import { PageTransition } from "@/components/ui/PageTransition";
import { PastelBlobBackdrop } from "@/components/ui/PastelBlobBackdrop";
import { AI_EXPLORER_MODULES, AI_TYPE, TypeCard } from "@/features/ai-guide/modules";
import { CT_LESSONS, ctLessonProgress } from "@/pages/student/CTCapsuleActivity";
import { hasMathLab } from "@/features/mathlab/data";
import { syncLessonProgress } from "@/features/ct/sync";
import { StatusEdge } from "@/components/ui/StatusLights";
import { experimentStatus } from "@/features/ai-guide/progress";

type Progress = "not_started" | "in_progress" | "completed";

function CapsuleTile({ id, code, title, progress, accent, index }: {
  id: string; code: string; title: string; progress: Progress; accent: string; index: number;
}) {
  const navigate = useNavigate();
  const inProgress = progress !== "not_started";

  // The tile opens the lesson; chapter lessons also get a MathLab button
  // that goes straight to that lesson's computational-graph problems.
  return (
    <motion.div
      role="button" tabIndex={0}
      onClick={() => navigate(`/student/ct/${id}`)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/student/ct/${id}`); } }}
      className="relative overflow-hidden flex flex-col items-start text-left rounded-2xl p-4 border transition-transform hover:-translate-y-0.5 active:translate-y-0 h-[168px] w-full cursor-pointer"
      style={{ background: "rgba(255,255,255,0.7)", borderColor: "rgba(31,36,64,0.08)" }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, duration: 0.35 }}
    >
      <StatusEdge status={progress} />
      <div className="flex items-center justify-between w-full mb-3 shrink-0">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${accent}1a` }}>
          <Boxes className="w-5 h-5" style={{ color: accent }} />
        </div>
        <span className="text-[11px] font-bold" style={{ color: "rgba(31,36,64,0.45)" }}>{code}</span>
      </div>
      <p className="font-extrabold text-sm mb-3 line-clamp-2 flex-1" style={{ color: "#1F2440" }}>{title}</p>
      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
        <span
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold"
          style={inProgress
            ? { background: "#dcfce7", color: "#15803d" }
            : { background: `${accent}18`, color: accent }}
        >
          {progress === "completed" ? "Review" : inProgress ? "Continue" : "Start"}
          <ArrowRight className="w-3 h-3" />
        </span>
        {hasMathLab(id) && (
          <button type="button"
            onClick={(e) => { e.stopPropagation(); navigate(`/student/ct/${id}/mathlab`); }}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-white hover:opacity-90"
            style={{ background: accent }} aria-label={`${title}: MathLab`}>
            <FlaskConical className="w-3 h-3" /> MathLab
          </button>
        )}
      </div>
    </motion.div>
  );
}

function AIModuleTile({ id, title, type, accent, index }: {
  id: string; title: string; type: "C" | "R"; accent: string; index: number;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const status = experimentStatus(resolveStudentId(user), id);

  return (
    <motion.button
      type="button"
      onClick={() => navigate(`/student/ai-explorer/${id}`)}
      aria-label={`${title} — ${AI_TYPE[type].name}`}
      className="relative overflow-hidden flex flex-col items-start text-left rounded-2xl p-4 border transition-transform hover:-translate-y-0.5 active:translate-y-0 h-[168px] w-full"
      style={{ background: "rgba(255,255,255,0.7)", borderColor: "rgba(31,36,64,0.08)" }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, duration: 0.35 }}
    >
      <StatusEdge status={status} />
      <div className="flex items-start justify-between w-full mb-3 shrink-0">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${accent}1a` }}>
          <BookOpen className="w-5 h-5" style={{ color: accent }} />
        </div>
        <TypeCard type={type} />
      </div>
      <p className="font-extrabold text-sm mb-3 line-clamp-2 flex-1" style={{ color: "#1F2440" }}>{title}</p>
      <span className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold shrink-0"
        style={status === "completed" ? { background: "#dcfce7", color: "#15803d" } : status === "in_progress" ? { background: "#fef3c7", color: "#a16207" } : { background: `${accent}18`, color: accent }}>
        {status === "completed" ? "Review" : status === "in_progress" ? "Continue" : "Start"} <ArrowRight className="w-3 h-3" />
      </span>
    </motion.button>
  );
}

// ── Tile carousel ────────────────────────────────────────────────────────────
// Shows at most 6 tiles (2×3) at a time. Anything past that lives on
// further pages, reached with transparent arrow buttons either side and a
// dot per page below — the arrows/dots only render at all when there's
// more than one page, so a card with 6 or fewer tiles looks exactly like a
// plain grid.
const TILES_PER_PAGE = 6;

function TileCarousel({ tiles, accent, focus }: { tiles: ReactNode[]; accent: string; focus?: string }) {
  const pages = useMemo(() => {
    const out: ReactNode[][] = [];
    for (let i = 0; i < tiles.length; i += TILES_PER_PAGE) out.push(tiles.slice(i, i + TILES_PER_PAGE));
    return out;
  }, [tiles]);
  // Opens at the page holding the tile keyed `focus` (the lesson just left), else the first; follows that
  // tile if it moves (the "Start here" guide tile arrives a moment later and shifts every tile along).
  const focusAt = focus ? tiles.findIndex((t) => isValidElement(t) && t.key === focus) : -1;
  const [page, setPage] = useState(() => (focusAt < 0 ? 0 : Math.floor(focusAt / TILES_PER_PAGE)));
  useEffect(() => { if (focusAt >= 0) setPage(Math.floor(focusAt / TILES_PER_PAGE)); }, [focusAt]);

  if (tiles.length === 0) return (
    <div className="flex min-h-[280px] items-center justify-center rounded-2xl border text-sm font-semibold"
      style={{ borderColor: "rgba(31,36,64,0.1)", color: "rgba(31,36,64,0.5)" }}>
      No topics here yet.
    </div>
  );

  const clamped = Math.min(page, pages.length - 1);
  const hasPrev = clamped > 0;
  const hasNext = clamped < pages.length - 1;

  return (
    <div>
      <div className="relative px-9">
        {pages.length > 1 && (
          <button type="button" onClick={() => setPage((p) => p - 1)} disabled={!hasPrev}
            aria-label="Previous"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-opacity disabled:opacity-0 disabled:pointer-events-none"
            style={{ background: "rgba(255,255,255,0.55)" }}>
            <ChevronLeft className="w-4 h-4" style={{ color: "#1F2440" }} />
          </button>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={clamped}
            initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {pages[clamped].map((tile, i) => <div key={i}>{tile}</div>)}
          </motion.div>
        </AnimatePresence>

        {pages.length > 1 && (
          <button type="button" onClick={() => setPage((p) => p + 1)} disabled={!hasNext}
            aria-label="Next"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-opacity disabled:opacity-0 disabled:pointer-events-none"
            style={{ background: "rgba(255,255,255,0.55)" }}>
            <ChevronRight className="w-4 h-4" style={{ color: "#1F2440" }} />
          </button>
        )}
      </div>

      {/* Always reserve this row's height, even with a single page — so a
          card with one page and a card with several end up exactly the
          same height instead of the dot-less one looking shorter. */}
      <div className="flex items-center justify-center gap-1.5 mt-4 h-1.5">
        {pages.length > 1 && pages.map((_, i) => (
          <button type="button" key={i} onClick={() => setPage(i)} aria-label={`Page ${i + 1}`}
            className="rounded-full transition-all"
            style={{ width: i === clamped ? 18 : 6, height: 6, background: i === clamped ? accent : `${accent}40` }} />
        ))}
      </div>
    </div>
  );
}

function ExplorerCardShell({ title, subtitle, accent, index, aiModules, capsules, locked, focus }: {
  title: string; subtitle: string; accent: string; index: number;
  focus?: string;
  locked?: boolean; aiModules?: boolean;
  capsules?: { id: string; code: string; title: string; progress: Progress }[];
}) {
  const tiles = aiModules
    ? AI_EXPLORER_MODULES.map((m, i) => <AIModuleTile key={m.id} id={m.id} title={m.title} type={m.type} accent={accent} index={i} />)
    : (capsules ?? []).map((c, i) => <CapsuleTile key={c.id} {...c} accent={accent} index={i} />);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focus) card.current?.scrollIntoView({ block: "center" }); }, [focus]);

  return (
    <motion.div ref={card}
      className="rounded-3xl p-4 sm:p-6 border"
      style={{ background: "rgba(255,255,255,0.55)", borderColor: "rgba(255,255,255,0.7)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.08, duration: 0.4 }}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 mb-1">
        <h2 className="font-display text-2xl font-extrabold" style={{ color: "#1F2440" }}>{title}</h2>
        {aiModules && (
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1.5 pt-1" aria-label="Module types">
            {(["C", "R"] as const).map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: "rgba(31,36,64,0.7)" }}>
                <TypeCard type={t} size={22} /> {AI_TYPE[t].name}
              </span>
            ))}
          </div>
        )}
      </div>
      <p className="text-sm font-semibold mb-5" style={{ color: "rgba(31,36,64,0.5)" }}>{subtitle}</p>

      {locked ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border px-6 py-14 text-center"
          style={{ borderColor: "rgba(31,36,64,0.12)", background: "rgba(255,255,255,0.5)" }}>
          <Lock className="h-8 w-8" style={{ color: accent }} />
          <p className="font-extrabold" style={{ color: "#1F2440" }}>Not assigned to your school yet</p>
          <p className="max-w-xs text-sm font-semibold" style={{ color: "rgba(31,36,64,0.55)" }}>
            Ask your school admin to get {title} unlocked.
          </p>
        </div>
      ) : (
        <TileCarousel tiles={tiles} accent={accent} focus={focus} />
      )}
    </motion.div>
  );
}


// ── Header ────────────────────────────────────────────────────────────────────

function GreetingBubble() {
  return (
    <motion.div className="inline-flex items-center gap-3 rounded-full pl-2 pr-5 py-2 border"
      style={{ background: "rgba(255,255,255,0.75)", borderColor: "rgba(255,255,255,0.8)" }}
      initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "#fef3c7" }}>
        <Sun className="w-4.5 h-4.5" style={{ color: "#c9a74d" }} />
      </span>
      <span className="min-w-0">
        <p className="font-extrabold text-sm leading-tight" style={{ color: "#1F2440" }}>Good to see you!</p>
        <p className="text-xs leading-tight" style={{ color: "rgba(31,36,64,0.55)" }}>Ready to explore and learn today?</p>
      </span>
    </motion.div>
  );
}

function DigitalClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const [time, period] = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).split(" ");
  const date = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  return (
    // Glass: see-through with a faint lavender tint, a bright rim, an inner glow
    // along the bottom edge and a diagonal glare, so it reads as glass even
    // where the backdrop behind it is plain.
    <motion.div className="relative overflow-hidden inline-flex flex-col items-center rounded-2xl px-5 py-2 border"
      style={{
        background: "linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.14) 48%, rgba(167,156,245,0.16) 100%)",
        borderColor: "rgba(255,255,255,0.95)",
        backdropFilter: "blur(14px) saturate(170%)", WebkitBackdropFilter: "blur(14px) saturate(170%)",
        boxShadow: "0 0 0 1px rgba(125,111,234,0.14), inset 0 1px 1px rgba(255,255,255,0.95), inset 0 -10px 18px -12px rgba(125,111,234,0.35), 0 14px 30px -16px rgba(52,44,140,0.45)",
      }}
      role="timer" aria-label={`${time} ${period}, ${date}`}
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <span aria-hidden="true" className="pointer-events-none absolute -top-6 -left-8 h-10 w-32 rotate-[-18deg]"
        style={{ background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0) 100%)" }} />
      <span className="relative font-display font-extrabold text-2xl leading-none tabular-nums tracking-wider" style={{ color: "#1F2440" }}>
        {time}<span className="ml-1.5 text-xs font-bold" style={{ color: "#7d6fea" }}>{period}</span>
      </span>
      <span className="relative mt-1 text-xs font-semibold leading-none" style={{ color: "rgba(31,36,64,0.55)" }}>{date}</span>
    </motion.div>
  );
}

function WelcomeBubble({ label, onProfile, onLogout }: {
  label: string; onProfile: () => void; onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const menuItem = "flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-left transition-colors";

  return (
    <div ref={ref} className="relative">
      <motion.button type="button" onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-3 rounded-full pl-4 pr-3 py-2 border transition-transform hover:-translate-y-0.5 active:translate-y-0"
        style={{ background: "rgba(255,255,255,0.75)", borderColor: "rgba(255,255,255,0.8)" }}
        initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <span className="text-right min-w-0">
          <p className="text-xs leading-tight" style={{ color: "rgba(31,36,64,0.55)" }}>Welcome back!</p>
          <p className="font-extrabold text-sm leading-tight" style={{ color: "#1F2440" }}>{label}</p>
        </span>
        <span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white font-extrabold text-xs"
          style={{ background: "#5062a4" }}>
          {label.slice(0, 1)}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} style={{ color: "rgba(31,36,64,0.45)" }} />
      </motion.button>

      {open && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.15 }}
          className="absolute right-0 mt-2 w-44 rounded-2xl border p-1.5 shadow-lg z-20"
          style={{ background: "rgba(255,255,255,0.95)", borderColor: "rgba(31,36,64,0.08)", backdropFilter: "blur(12px)" }}>
          <button type="button" onClick={() => { setOpen(false); onProfile(); }}
            className={menuItem} style={{ color: "#1F2440" }}>
            <UserIcon className="w-4 h-4" style={{ color: "#5062a4" }} /> Profile
          </button>
          <button type="button" onClick={() => { setOpen(false); onLogout(); }}
            className={menuItem} style={{ color: "#b3261e" }}>
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </motion.div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
// Student landing page for the two sample activities.

export function StudentRoadmap() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Back from an AI Explorer experiment lands on that experiment's page of the AI Explorer card.
  const fromExplorer = (useLocation().state as { aiExplorer?: string } | null)?.aiExplorer;
  const sid = resolveStudentId(user);

  const mine = useMyContent();
  const capsules = CT_LESSONS.map((c) => ({
    id: c.id, code: `Grade ${c.grade}`, title: c.title, progress: ctLessonProgress(sid, c.id),
  }));

  useEffect(() => {
    if (user?.role === "student") syncLessonProgress(sid).catch(() => null);
  }, [sid, user?.role]);

  return (
    <PageTransition>
      {/* No StudentLayout wrapper here (see App.tsx) — this is the post-login
          landing page, full-bleed with no sidebar, matching the reference
          design exactly, so there's no parent padding to bleed out of. */}
      <div className="relative min-h-screen overflow-hidden">
        <PastelBlobBackdrop animated />

        <div className="relative z-10 px-5 md:px-10 pt-6 pb-12">
          {/* Header bubbles */}
          {/* From tablet width up: three columns with equal 1fr sides, so the
              clock sits exactly at the horizontal centre of the page no matter
              how wide the greeting and profile bubbles are. */}
          <div className="flex items-center justify-between gap-4 flex-wrap md:grid md:grid-cols-[1fr_auto_1fr]">
            <div className="flex justify-start"><GreetingBubble /></div>
            <DigitalClock />
            <div className="flex justify-end">
              <WelcomeBubble label="Student"
                onProfile={() => navigate("/student/profile")}
                onLogout={() => { logout(); navigate("/login"); }} />
            </div>
          </div>

          {/* Logo — centered in normal flow below the bubble row (not
              overlapping it). */}
          <div className="hidden sm:flex justify-center pt-8">
            <img src="/logos/rai-wordmark.webp" alt="Rai — Recipe AI" className="h-20 w-auto object-contain" />
          </div>

          {/* Explorer cards. 2cm (~76px) below the logo. */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-[38px]" style={{ marginTop: 60 }}>
            <ExplorerCardShell
              title="Computational Thinking" subtitle="Core Thinking Skills"
              accent="#7d6fea" index={0}
              capsules={capsules} locked={mine !== null && !mine.has("ct")}
            />
            <ExplorerCardShell
              title="AI Explorer" subtitle="Classification & Regression"
              accent="#5062a4" index={1} aiModules locked={mine !== null && !mine.has("ai_explorer")} focus={fromExplorer}
            />
          </div>
          <nav aria-label="Student screens" className="mt-6 flex flex-wrap gap-4 text-sm font-bold text-primary">
            <Link to="/student/progress">Progress</Link>
            <Link to="/student/badges">Skill Badges</Link>
            <Link to="/student/analytics">Performance Insights</Link>
          </nav>
        </div>
      </div>
    </PageTransition>
  );
}
