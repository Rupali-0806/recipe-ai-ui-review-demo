// The middle app frame (grades 7–8). Same layout as the junior and senior
// looks — a sticky top bar over the page, the content below — in the bold,
// graphic style: ink-outlined blocks with hard offset shadows.
//   logo · page switcher · a digital clock in the middle · streak and XP ·
//   light/dark · the student menu.
// Below laptop width the page switcher folds into the student menu.
import { AnimatePresence, motion } from "framer-motion";
import { Award, BarChart3, ChevronDown, Flame, House, LogOut, Moon, Sparkles, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useUiTheme } from "@/theme/UiTheme";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { MadeByEigenloop } from "@/ui/brand/Eigenloop";
import { ReadyDot, useBadgesReady, useMyStats } from "@/ui/junior/kit";
import { MiddleBackdrop } from "@/ui/middle/Backdrop";

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/student/home", label: "Home", icon: House },
  { to: "/student/progress", label: "Progress", icon: BarChart3 },
  { to: "/student/badges", label: "Badges", icon: Award },
];

/** The outlined block every control in the bar sits in. */
const BLOCK = "border-2 border-[rgb(var(--m-line))] bg-k-surface shadow-[3px_3px_0_rgb(var(--m-shadow))]";

// ── Small pieces ─────────────────────────────────────────────────────────────

export function MiddleThemeToggle() {
  const { dark, toggleDark } = useUiTheme();
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={toggleDark} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`relative flex h-11 w-[80px] shrink-0 items-center rounded-[12px] p-[3px] transition-[transform,box-shadow] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${BLOCK}`}>
      <motion.span layout transition={{ type: "spring", stiffness: 520, damping: 34 }}
        className="relative z-10 flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border-2 border-[rgb(var(--m-line))]"
        style={{ marginLeft: dark ? 36 : 0, background: dark ? "rgb(var(--k-primary))" : "rgb(var(--k-sun))", color: dark ? "rgb(var(--k-on-primary))" : "rgb(24 20 38)" }}>
        {dark ? <Moon className="h-4 w-4" strokeWidth={2.5} /> : <Sun className="h-4 w-4" strokeWidth={2.5} />}
      </motion.span>
      <span className={`absolute top-1/2 -translate-y-1/2 text-k-ink-faint ${dark ? "left-3" : "right-3"}`} aria-hidden="true">
        {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}

/** A digital clock: bold tabular digits, a blinking colon, an AM/PM tag, seconds and the date. */
export function MiddleClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const h = String(now.getHours() % 12 || 12).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const sec = String(now.getSeconds()).padStart(2, "0");
  const ampm = now.getHours() < 12 ? "AM" : "PM";
  const day = now.toLocaleDateString("en-US", { weekday: "short" });
  const date = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return (
    <div role="timer" aria-label={`${h}:${m} ${ampm}, ${day} ${date}`} className={`flex h-12 items-center gap-3 rounded-[14px] pl-3.5 pr-3 ${BLOCK}`}>
      <span className="flex items-center gap-1.5 font-kid font-extrabold tabular-nums leading-none text-k-ink" aria-hidden="true">
        <span className="text-h5 tracking-[-0.03em]">{h}<span className="k-colon mx-[1px] text-k-primary-ink">:</span>{m}</span>
        <span className="flex flex-col items-start gap-[2px]">
          <span className="rounded-[4px] border-[1.5px] border-[rgb(var(--m-line))] bg-[rgb(var(--m-lime))] px-1 py-[1px] text-cap text-[#181426]">{ampm}</span>
          <span className="pl-[1px] text-cap text-k-ink-faint">{sec}</span>
        </span>
      </span>
      <span className="h-7 w-[2px] rounded-full bg-[rgb(var(--m-line))]" aria-hidden="true" />
      <span className="text-cap font-bold leading-tight text-k-ink" aria-hidden="true">{day}<span className="block font-semibold text-k-ink-soft">{date}</span></span>
    </div>
  );
}

function StatChip({ icon, value, label, face }: { icon: ReactNode; value: ReactNode; label: string; face: string }) {
  return (
    <span className={`hidden h-11 items-center gap-2 rounded-[12px] pl-1 pr-3 sm:inline-flex ${BLOCK}`} title={label}>
      <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[8px] border-2 border-[rgb(var(--m-line))]" style={{ background: face }}>{icon}</span>
      <span className="font-kid text-copy-lg font-extrabold tabular-nums text-k-ink">{value}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-[9px] border-2 border-[rgb(var(--m-line))] font-kid font-extrabold text-[#181426]"
      style={{ width: size, height: size, fontSize: size * 0.46, background: "rgb(var(--m-lime))" }}>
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
        className={`flex h-11 items-center gap-2 rounded-[12px] pl-1 pr-2.5 transition-[transform,box-shadow] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${BLOCK}`}>
        <Avatar name={name} />
        <span className="hidden max-w-[110px] truncate text-sm font-bold text-k-ink sm:block">{name.split(" ")[0]}</span>
        <ChevronDown className={`h-4 w-4 text-k-ink transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={2.5} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.12 }}
            className="m-box absolute right-0 top-full z-50 mt-3 w-64 origin-top-right rounded-[14px] bg-k-surface p-1.5" style={{ boxShadow: "6px 6px 0 rgb(var(--m-shadow))" }}>
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <Avatar name={name} size={38} />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-k-ink">{name}</p>
                <p className="truncate text-xs font-semibold text-k-ink-soft">{user?.organization_name || "Student"}</p>
              </div>
            </div>
            <div className="my-1 h-[2px] bg-[rgb(var(--m-line))]" />
            {isStudent && NAV.map((n) => <MenuItem key={n.to} icon={n.icon} onClick={() => go(n.to)}>{n.label}</MenuItem>)}
            <MenuItem icon={UserRound} onClick={() => go(user?.role === "super_admin" ? "/admin" : "/student/profile")}>Profile and looks</MenuItem>
            <div className="my-1 h-[2px] bg-[rgb(var(--m-line))]" />
            <MenuItem icon={LogOut} danger onClick={() => { setOpen(false); logout(); navigate("/login"); }}>Log out</MenuItem>
            <div className="my-1 h-[2px] bg-[rgb(var(--m-line))]" />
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
      className={`flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-sm font-bold transition-colors ${danger ? "text-k-coral-ink hover:bg-k-coral-soft" : "text-k-ink hover:bg-[rgb(var(--m-lime))] hover:text-[#181426]"}`}>
      <I className="h-4 w-4" strokeWidth={2.4} />{children}
    </button>
  );
}

// ── Top bar ──────────────────────────────────────────────────────────────────

export function MiddleTopBar({ children, center }: { children?: ReactNode; center?: ReactNode }) {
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
    <header className={`sticky top-0 z-30 flex items-center gap-2.5 px-4 transition-[padding,background,border-color] duration-200 sm:gap-3 sm:px-8 ${scrolled ? "border-b-2 border-[rgb(var(--m-line))] bg-[rgb(var(--m-paper))] py-2.5" : "border-b-2 border-transparent pb-1 pt-4 sm:pt-5"}`}>
      <button type="button" onClick={() => navigate("/student/home")} className="shrink-0 rounded-[10px] px-1" aria-label="Rai — Recipe AI, home">
        <RaiLogo size={38} dark={dark} />
      </button>

      {isStudent && (
        <nav className={`ml-3 hidden items-center gap-1 rounded-[14px] p-1 lg:flex ${BLOCK}`} aria-label="Student pages">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="relative inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 text-ui font-bold">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="m-nav" className="absolute inset-0 rounded-[10px] border-2 border-[rgb(var(--m-line))] bg-k-primary" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                  <n.icon className={`relative h-4 w-4 ${isActive ? "text-white" : "text-k-ink-soft"}`} strokeWidth={2.4} />
                  <span className={`relative ${isActive ? "text-white" : "text-k-ink"}`}>{n.label}</span>
                  {n.to === "/student/badges" && <ReadyDot n={ready} className="relative border-2 border-[rgb(var(--m-line))]" />}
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
          <StatChip icon={<Flame className="h-4 w-4 text-white" strokeWidth={2.5} />} face="rgb(var(--k-coral))" value={stats.streak_days} label="day streak" />
          <StatChip icon={<Sparkles className="h-4 w-4 text-[#181426]" strokeWidth={2.5} />} face="rgb(var(--k-sun))" value={stats.xp_total.toLocaleString()} label="XP" />
        </>
      )}
      <MiddleThemeToggle />
      <UserMenu />
    </header>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

/** A middle page: the backdrop, the top bar, and room for content (same frame as JuniorPage). */
export function MiddlePage({ children, bar, center, wide = false }: { children: ReactNode; bar?: ReactNode; center?: ReactNode; wide?: boolean }) {
  return (
    <div className="relative min-h-screen min-h-[100dvh] font-kidbody text-k-ink">
      <MiddleBackdrop />
      <MiddleTopBar center={center}>{bar && <span className={`s-bell flex h-11 items-center rounded-[12px] px-0.5 ${BLOCK}`}>{bar}</span>}</MiddleTopBar>
      <main className={`relative z-10 mx-auto w-full ${wide ? "max-w-[1440px]" : "max-w-[1200px]"} px-4 pb-24 pt-6 sm:px-8`}>{children}</main>
    </div>
  );
}
