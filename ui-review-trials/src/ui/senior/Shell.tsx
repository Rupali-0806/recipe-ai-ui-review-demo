// The senior app frame (grades 8–10). Same layout as the junior look — a
// sticky top bar over the page, the content below — in the senior style:
//   logo · page switcher (a segmented control) · a monospace digital clock in
//   the middle · streak and XP · light/dark · the student menu.
// Below laptop width the page switcher folds into the student menu, as in
// the junior look.
import { AnimatePresence, motion } from "framer-motion";
import { Award, BarChart3, ChevronDown, Flame, House, LogOut, Moon, Sparkles, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useUiTheme } from "@/theme/UiTheme";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { MadeByEigenloop } from "@/ui/brand/Eigenloop";
import { ReadyDot, useBadgesReady, useMyStats } from "@/ui/junior/kit";
import { SeniorBackdrop } from "@/ui/senior/Backdrop";

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/student/home", label: "Home", icon: House },
  { to: "/student/progress", label: "Progress", icon: BarChart3 },
  { to: "/student/badges", label: "Badges", icon: Award },
];

// ── Small pieces ─────────────────────────────────────────────────────────────

export function SeniorThemeToggle({ className = "" }: { className?: string }) {
  const { dark, toggleDark } = useUiTheme();
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={toggleDark} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`relative flex h-[42px] w-[76px] shrink-0 items-center rounded-[12px] border border-k-border bg-k-surface p-1 ${className}`}>
      <motion.span layout transition={{ type: "spring", stiffness: 520, damping: 34 }}
        className="relative z-10 flex h-8 w-8 items-center justify-center rounded-[9px] text-white"
        style={{ marginLeft: dark ? 34 : 0, background: dark ? "linear-gradient(135deg,#6d66f2,#3a32b8)" : "linear-gradient(135deg,#ffc94d,#f59e0b)", boxShadow: dark ? "0 4px 14px -4px rgb(109 102 242 / 0.8)" : "0 4px 14px -4px rgb(245 158 11 / 0.8)" }}>
        {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </motion.span>
      <span className={`absolute top-1/2 -translate-y-1/2 text-k-ink-faint ${dark ? "left-3" : "right-3"}`} aria-hidden="true">
        {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}

/** A digital clock in monospace: hours and minutes with a blinking colon, seconds, AM/PM and the date. */
export function SeniorClock({ className = "" }: { className?: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const h = String(now.getHours() % 12 || 12).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const sec = String(now.getSeconds()).padStart(2, "0");
  const ampm = now.getHours() < 12 ? "AM" : "PM";
  const day = now.toLocaleDateString("en-US", { weekday: "short" });
  const date = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return (
    <div role="timer" aria-label={`${h}:${m} ${ampm}, ${day} ${date}`}
      className={`flex h-[46px] items-center gap-3 rounded-[14px] border border-k-border bg-k-surface/80 pl-3.5 pr-3 backdrop-blur ${className}`}>
      <span className="flex items-baseline font-mono-s text-h5 font-semibold tabular-nums leading-none text-k-ink" aria-hidden="true">
        {h}<span className="k-colon -mx-[3px] text-k-primary-ink">:</span>{m}
        <span className="ml-1.5 flex flex-col text-cap leading-[1.15] text-k-ink-faint"><span className="text-k-primary-ink">{ampm}</span><span>{sec}</span></span>
      </span>
      <span className="h-6 w-px bg-k-border" aria-hidden="true" />
      <span className="text-cap font-semibold leading-tight text-k-ink-soft" aria-hidden="true">{day}<span className="block font-medium text-k-ink-faint">{date}</span></span>
    </div>
  );
}

function StatChip({ icon, value, label }: { icon: ReactNode; value: ReactNode; label: string }) {
  return (
    <span className="hidden h-[42px] items-center gap-2 rounded-[12px] border border-k-border bg-k-surface px-3 sm:inline-flex" title={label}>
      {icon}
      <span className="font-mono-s text-copy font-semibold tabular-nums text-k-ink">{value}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Avatar({ name, size = 30 }: { name: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-[9px] font-kid font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.45, background: "linear-gradient(135deg, rgb(var(--k-primary)), rgb(var(--k-teal)))" }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const { dark } = useUiTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const name = user?.full_name?.trim() || "Student";
  const isStudent = user?.role === "student";
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", esc); };
  }, [open]);
  const go = (to: string) => { setOpen(false); navigate(to); };
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="flex h-[42px] items-center gap-2 rounded-[12px] border border-k-border bg-k-surface pl-1.5 pr-2.5 transition-colors hover:bg-k-surface-2">
        <Avatar name={name} />
        <span className="hidden max-w-[110px] truncate text-sm font-semibold text-k-ink sm:block">{name.split(" ")[0]}</span>
        <ChevronDown className={`h-4 w-4 text-k-ink-faint transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }} transition={{ duration: 0.14 }}
            className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right rounded-[14px] border border-k-border bg-k-surface p-1.5" style={{ boxShadow: "var(--k-pop-shadow)" }}>
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <Avatar name={name} size={36} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-k-ink">{name}</p>
                <p className="truncate text-xs text-k-ink-faint">{user?.organization_name || "Student"}</p>
              </div>
            </div>
            <div className="my-1 h-px bg-k-border" />
            {isStudent && NAV.map((n) => <MenuItem key={n.to} icon={n.icon} onClick={() => go(n.to)}>{n.label}</MenuItem>)}
            <MenuItem icon={UserRound} onClick={() => go(user?.role === "super_admin" ? "/admin" : "/student/profile")}>Profile and looks</MenuItem>
            <div className="my-1 h-px bg-k-border" />
            <MenuItem icon={LogOut} danger onClick={() => { setOpen(false); logout(); navigate("/login"); }}>Log out</MenuItem>
            <div className="my-1 h-px bg-k-border" />
            <MadeByEigenloop dark={dark} links className="py-2.5 text-k-ink-faint" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({ icon: I, children, onClick, danger }: { icon: LucideIcon; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-sm font-medium transition-colors hover:bg-k-surface-2 ${danger ? "text-k-coral-ink" : "text-k-ink"}`}>
      <I className="h-4 w-4 opacity-80" />{children}
    </button>
  );
}

// ── Top bar ──────────────────────────────────────────────────────────────────

export function SeniorTopBar({ children, center }: { children?: ReactNode; center?: ReactNode }) {
  const ready = useBadgesReady();
  const { user } = useAuth();
  const navigate = useNavigate();
  const stats = useMyStats();
  const { dark } = useUiTheme();
  const isStudent = user?.role === "student";
  // On Home the welcome panel already shows streak and XP, so the bar leaves them out.
  const onHome = useLocation().pathname === "/student/home";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`sticky top-0 z-30 flex items-center gap-2.5 px-4 transition-[padding,background,border-color] duration-300 sm:gap-3 sm:px-8 ${scrolled ? "border-b border-k-border bg-k-bg-mid/80 py-2.5 backdrop-blur-xl" : "border-b border-transparent pb-1 pt-4 sm:pt-5"}`}>
      <button type="button" onClick={() => navigate("/student/home")} className="shrink-0 rounded-[10px] px-1" aria-label="Rai — Recipe AI, home">
        <RaiLogo size={36} dark={dark} />
      </button>

      {isStudent && (
        <nav className="ml-3 hidden items-center gap-0.5 rounded-[14px] border border-k-border bg-k-surface/80 p-1 backdrop-blur lg:flex" aria-label="Student pages">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="relative inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 text-ui font-semibold">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="s-nav" className="absolute inset-0 rounded-[10px] bg-k-ink" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                  <n.icon className={`relative h-4 w-4 ${isActive ? "text-k-surface" : "text-k-ink-faint"}`} />
                  <span className={`relative ${isActive ? "text-k-surface" : "text-k-ink-soft"}`}>{n.label}</span>
                  {n.to === "/student/badges" && <ReadyDot n={ready} className="relative !h-[18px] !min-w-[18px] !text-cap" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}

      <div className="flex flex-1 justify-center">{center && <div className="hidden xl:block">{center}</div>}</div>
      {children}
      {stats && !onHome && (
        <>
          <StatChip icon={<Flame className="h-4 w-4 text-k-coral" />} value={stats.streak_days} label="day streak" />
          <StatChip icon={<Sparkles className="h-4 w-4 text-k-sun" />} value={stats.xp_total.toLocaleString()} label="XP" />
        </>
      )}
      <SeniorThemeToggle />
      <UserMenu />
    </header>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

/** A senior page: the backdrop, the top bar, and room for content (same frame as JuniorPage). */
export function SeniorPage({ children, bar, center, wide = false }: { children: ReactNode; bar?: ReactNode; center?: ReactNode; wide?: boolean }) {
  return (
    <div className="relative min-h-screen min-h-[100dvh] font-kidbody text-k-ink">
      <SeniorBackdrop />
      <SeniorTopBar center={center}>{bar && <span className="s-bell flex h-[42px] items-center rounded-[12px] border border-k-border bg-k-surface px-0.5">{bar}</span>}</SeniorTopBar>
      <main className={`relative z-10 mx-auto w-full ${wide ? "max-w-[1440px]" : "max-w-[1200px]"} px-4 pb-24 pt-6 sm:px-8`}>{children}</main>
    </div>
  );
}
