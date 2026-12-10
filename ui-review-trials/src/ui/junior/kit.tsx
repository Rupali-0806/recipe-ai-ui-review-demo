// Building blocks shared by every junior page: 3D emoji art, the day/night
// switch, progress ring, status pill, and the top bar with the student menu.
import { AnimatePresence, motion } from "framer-motion";
import { Award, BarChart3, Check, ChevronDown, Flame, LogOut, Map, Moon, Sparkles, Sun, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { getStudentBadges, getStudentProgress, resolveStudentId, type ProgressResponse } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { useUiTheme } from "@/theme/UiTheme";
import { JuniorBackdrop } from "@/ui/junior/Backdrop";
import { RaiLogo } from "@/ui/brand/RaiLogo";

// ── Day / night switch ───────────────────────────────────────────────────────

export function DayNightSwitch({ className = "" }: { className?: string }) {
  const { dark, toggleDark } = useUiTheme();
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label={dark ? "Switch to day mode" : "Switch to night mode"} onClick={toggleDark}
      className={`relative h-12 w-[88px] rounded-full p-1 shrink-0 transition-colors duration-500 ${className}`}
      style={{ background: dark ? "linear-gradient(135deg,#1b1a4f,#3a2a8a)" : "linear-gradient(135deg,#8fd3ff,#4fb0ff)", boxShadow: "inset 0 2px 6px rgba(0,0,0,0.25), 0 calc(4px * var(--k-lip)) 0 rgb(var(--k-border))" }}>
      {dark
        ? <span className="absolute left-3 top-3 flex gap-1.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="k-star w-1 h-1 rounded-full bg-white" style={{ animationDelay: `${i * 0.5}s` }} />)}</span>
        : <span className="absolute right-3 top-[14px] w-6 h-3 rounded-full bg-white/90" aria-hidden="true" />}
      <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full"
        style={{ marginLeft: dark ? 40 : 0, background: dark ? "radial-gradient(circle at 40% 38%,#fffbe6,#e9d79a)" : "radial-gradient(circle at 40% 38%,#fff6b8,#ffc21a)", boxShadow: "0 3px 8px rgba(0,0,0,0.25)" }}>
        {dark ? <Moon className="h-5 w-5 text-[#7a6420]" /> : <Sun className="h-5 w-5 text-[#a86a00]" />}
      </motion.span>
    </button>
  );
}

// ── Progress ring ────────────────────────────────────────────────────────────

export function Ring({ value, max, size = 64, stroke = 8, color = "var(--k-primary)", children }: {
  value: number; max: number; size?: number; stroke?: number; color?: string; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--k-surface-3))" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`rgb(${color})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

// ── Lesson status ────────────────────────────────────────────────────────────

export type Status = "not_started" | "in_progress" | "completed";

/** A lesson's status as a traffic light: red = not started, yellow = in progress (resume it), green = completed. */
export const STATUS_LIGHT: Record<Status, { label: string; short: string; tone: "coral" | "sun" | "mint" }> = {
  not_started: { label: "Not started", short: "New", tone: "coral" },
  in_progress: { label: "Resume", short: "Resume", tone: "sun" },
  completed: { label: "Completed", short: "Done", tone: "mint" },
};

export function StatusPill({ status }: { status: Status }) {
  const s = STATUS_LIGHT[status];
  // The cards already say "Resume" on their button, so the pill names the state.
  const label = status === "in_progress" ? "In progress" : s.label;
  // In a narrow card the pill uses a one-word label (see .k-card-foot in theme/junior.css).
  const short = status === "in_progress" ? "Started" : s.short;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold"
      style={{ background: `rgb(var(--k-${s.tone}-soft))`, color: s.tone === "sun" ? "rgb(var(--k-sun-ink))" : `rgb(var(--k-${s.tone}-ink))` }}>
      <span className="k-pill-dot relative flex h-2.5 w-2.5" aria-hidden="true">
        {status === "in_progress" && <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: `rgb(var(--k-${s.tone}))` }} />}
        <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: `rgb(var(--k-${s.tone}))`, boxShadow: `0 0 0 2px rgb(var(--k-${s.tone}) / 0.25)` }} />
      </span>
      {status === "completed" && <Check className="-ml-0.5 h-3 w-3" strokeWidth={3.4} aria-hidden="true" />}
      <span className="k-pill-short">{short}</span><span className="k-pill-long">{label}</span>
    </span>
  );
}

/** The same light as a strip along a tile's bottom edge (the tile must be relative + overflow-hidden). */
export function StatusEdge({ status }: { status: Status }) {
  const t = STATUS_LIGHT[status].tone;
  return <span aria-hidden="true" className="k-status-edge pointer-events-none absolute inset-x-0 bottom-0 h-[5px]" style={{ background: `rgb(var(--k-${t}))` }} />;
}

// ── Digital clock ────────────────────────────────────────────────────────────

/** A digital clock: big tabular digits, a blinking colon, seconds, AM/PM and the date. */
export function DigitalClock({ className = "" }: { className?: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const h = now.getHours() % 12 || 12;
  const m = String(now.getMinutes()).padStart(2, "0");
  const sec = String(now.getSeconds()).padStart(2, "0");
  const ampm = now.getHours() < 12 ? "AM" : "PM";
  const date = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  return (
    <div role="timer" aria-label={`${h}:${m} ${ampm}, ${date}`}
      className={`k-glass flex items-center gap-3 rounded-[22px] px-4 py-1.5 ${className}`} style={{ boxShadow: "0 12px 26px -20px rgb(var(--k-shadow) / 0.6)" }}>
      <span className="flex items-baseline font-kid font-bold tabular-nums leading-none text-k-ink" aria-hidden="true">
        <span className="text-h4">{String(h).padStart(2, "0")}</span>
        <span className="k-colon mx-0.5 text-h4 text-k-primary-ink">:</span>
        <span className="text-h4">{m}</span>
        <span className="ml-1.5 flex flex-col items-start leading-none">
          <span className="text-meta text-k-primary-ink">{ampm}</span>
          <span className="text-cap text-k-ink-faint">{sec}</span>
        </span>
      </span>
      <span className="h-8 w-px bg-k-border" aria-hidden="true" />
      <span className="text-meta font-extrabold leading-tight text-k-ink-soft" aria-hidden="true">{date.split(", ")[0]}<span className="block text-k-ink-faint">{date.split(", ")[1]}</span></span>
    </div>
  );
}

// ── Top bar ──────────────────────────────────────────────────────────────────

export function useMyStats() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const [p, setP] = useState<ProgressResponse | null>(null);
  useEffect(() => {
    if (user?.role !== "student") return;
    getStudentProgress(sid).then(setP).catch(() => null);
  }, [sid, user?.role]);
  return p;
}

/** How many badges are earned but not yet collected (rechecked on every page change,
 *  so the count drops as soon as one is claimed). */
export function useBadgesReady() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const { pathname } = useLocation();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (user?.role !== "student") return;
    let live = true;
    getStudentBadges(sid).then((b) => live && setN(b.filter((x) => x.earned && !x.claimed).length)).catch(() => null);
    return () => { live = false; };
  }, [sid, user?.role, pathname]);
  return n;
}

/** A small count bubble for the Badges menu item (nothing when there is nothing to collect). */
export function ReadyDot({ n, className = "" }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <span className={`flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-k-coral px-1.5 text-cap font-bold leading-none text-white ${className}`}
      aria-label={`${n} ${n === 1 ? "badge" : "badges"} ready to collect`} title={`${n} ready to collect`}>
      {n}
    </span>
  );
}

const NAV = [
  { to: "/student/home", label: "My worlds", icon: Map },
  { to: "/student/progress", label: "My progress", icon: BarChart3 },
  { to: "/student/badges", label: "My badges", icon: Award },
];

function StatChip({ icon, value, label, tone }: { icon: ReactNode; value: ReactNode; label: string; tone: string }) {
  return (
    <span className={`hidden sm:inline-flex items-center gap-1.5 rounded-full pl-1.5 pr-3.5 h-11 font-kid font-semibold text-k-ink k-card !border-[1.5px] !rounded-full`} title={label}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-full ${tone}`}>{icon}</span>
      <span className="text-lg leading-none tabular-nums">{value}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function TopBar({ children, center }: { children?: ReactNode; center?: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const stats = useMyStats();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const name = user?.full_name?.trim() || "Student";
  const isStudent = user?.role === "student";
  const { dark } = useUiTheme();
  // Once the page scrolls, the bar stays on top as frosted glass.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <header className={`sticky top-0 z-30 flex items-center gap-3 px-4 sm:px-8 transition-[padding,background,box-shadow] duration-300 ${scrolled ? "k-glass !border-x-0 !border-t-0 py-2.5 shadow-[0_12px_30px_-22px_rgb(var(--k-shadow)/0.6)]" : "pt-4 sm:pt-5 pb-1"}`}>
      <button type="button" onClick={() => navigate("/student/home")} className="shrink-0 rounded-2xl px-1" aria-label="Rai — Recipe AI, home">
        <RaiLogo size={40} dark={dark} />
      </button>

      {isStudent && (
        <nav className="hidden lg:flex items-center gap-1 ml-4 rounded-full p-1.5 k-glass" aria-label="Student pages">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="relative rounded-full px-4 h-10 inline-flex items-center gap-2 font-kid font-semibold text-copy">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="k-nav" className="absolute inset-0 rounded-full bg-k-primary" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                  <n.icon className={`relative h-4 w-4 ${isActive ? "text-white" : "text-k-primary-ink"}`} />
                  <span className={`relative ${isActive ? "text-white" : "text-k-ink"}`}>{n.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}

      <div className="flex flex-1 justify-center">{center && <div className="hidden xl:block">{center}</div>}</div>
      {children}
      {stats && (
        <>
          <StatChip icon={<Flame className="h-4 w-4 text-white" />} value={stats.streak_days} label="day streak" tone="bg-k-coral" />
          <StatChip icon={<Sparkles className="h-4 w-4 text-[#5a3b00]" />} value={stats.xp_total.toLocaleString()} label="XP" tone="bg-k-sun" />
        </>
      )}
      <DayNightSwitch />

      <div ref={ref} className="relative">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu"
          className="flex items-center gap-2 rounded-full pl-1.5 pr-3 h-12 k-card !rounded-full !border-[1.5px]">
          <span className="flex h-9 w-9 items-center justify-center rounded-full font-kid text-lg font-bold text-white"
            style={{ background: "linear-gradient(135deg, rgb(var(--k-primary)), rgb(var(--k-sky)))" }}>{name.slice(0, 1).toUpperCase()}</span>
          <span className="hidden sm:block max-w-[120px] truncate font-kid font-semibold text-k-ink">{name.split(" ")[0]}</span>
          <ChevronDown className={`h-4 w-4 text-k-ink-faint transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <AnimatePresence>
          {open && (
            <motion.div role="menu" initial={{ opacity: 0, y: -8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.16 }} className="absolute right-0 mt-3 w-60 k-card p-2 origin-top-right" style={{ boxShadow: "var(--k-pop-shadow)" }}>
              <div className="px-3 py-2.5">
                <p className="font-kid text-lg font-bold text-k-ink truncate">{name}</p>
                <p className="text-xs font-bold text-k-ink-soft truncate">{user?.organization_name || "Student"}</p>
              </div>
              {isStudent && NAV.map((n) => (
                <MenuItem key={n.to} icon={<n.icon className="h-[18px] w-[18px] text-k-primary-ink" />} onClick={() => { setOpen(false); navigate(n.to); }}>{n.label}</MenuItem>
              ))}
              <MenuItem icon={<UserRound className="h-[18px] w-[18px] text-k-primary-ink" />} onClick={() => { setOpen(false); navigate(user?.role === "super_admin" ? "/admin" : "/student/profile"); }}>Profile & looks</MenuItem>
              <div className="my-1.5 h-px bg-k-border" />
              <MenuItem icon={<LogOut className="h-[18px] w-[18px]" />} danger onClick={() => { logout(); navigate("/login"); }}>Log out</MenuItem>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

function MenuItem({ icon, children, onClick, danger }: { icon: ReactNode; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-copy font-bold transition-colors hover:bg-k-surface-2 ${danger ? "text-k-coral-ink" : "text-k-ink"}`}>
      {icon}{children}
    </button>
  );
}

/** A junior page: the world backdrop, the top bar, and room for content. */
export function JuniorPage({ children, bar, center, wide = false }: { children: ReactNode; bar?: ReactNode; center?: ReactNode; wide?: boolean }) {
  return (
    <div className="relative min-h-screen min-h-[100dvh] font-kidbody text-k-ink">
      <JuniorBackdrop sunSide="center" />
      <TopBar center={center}>{bar}</TopBar>
      <main className={`relative z-10 mx-auto w-full ${wide ? "max-w-[1440px]" : "max-w-[1200px]"} px-4 sm:px-8 pt-6 pb-24`}>{children}</main>
    </div>
  );
}
