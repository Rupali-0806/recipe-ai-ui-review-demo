// The junior app frame (grades 5–6):
//   laptops — a floating white side menu (the logo, each page with its own colour,
//             a "Rio is here to help" note, day/night, the student),
//             and a slim strip over the page with the clock, notes, streak and XP;
//   phones  — a top bar (logo, notes, streak, the student) and a floating tab bar
//             at the bottom with the same pages, in easy reach of a thumb.
// Behind every page: soft colour glows at the edges and faint, many-coloured maths
// doodles, strongest at the edges and fading towards the content (KidsBackdrop).
import { AnimatePresence, motion } from "framer-motion";
import { Award, BarChart3, Flame, House, LogOut, Moon, Sparkles, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useUiTheme } from "@/theme/UiTheme";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { MadeByEigenloop } from "@/ui/brand/Eigenloop";
import { ReadyDot, useBadgesReady, useMyStats } from "@/ui/junior/kit";
import { AgentAvatar } from "@/features/agent/agent";

const NAV: { to: string; label: string; short: string; icon: LucideIcon; tone: string }[] = [
  { to: "/student/home", label: "Home", short: "Home", icon: House, tone: "primary" },
  { to: "/student/progress", label: "My progress", short: "Progress", icon: BarChart3, tone: "mint" },
  { to: "/student/badges", label: "Badges", short: "Badges", icon: Award, tone: "sun" },
  { to: "/student/profile", label: "Me", short: "Me", icon: UserRound, tone: "sky" },
];

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now;
}

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-kid font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.44, background: "linear-gradient(135deg, rgb(var(--k-primary)), rgb(var(--k-sky)))" }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Day / night as a two-way switch with words, so it is obvious what it does. */
function DayNight({ compact = false }: { compact?: boolean }) {
  const { dark, setMode } = useUiTheme();
  if (compact) return (
    <button type="button" onClick={() => setMode(dark ? "light" : "dark")} aria-label={dark ? "Switch to day" : "Switch to night"}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-k-surface-2 text-k-ink">
      {dark ? <Moon className="h-5 w-5 text-k-primary-ink" /> : <Sun className="h-5 w-5 text-[#e0a100]" />}
    </button>
  );
  return (
    <div className="relative grid grid-cols-2 rounded-[16px] bg-k-surface-2 p-1" role="radiogroup" aria-label="Day or night">
      {([["light", "Day", Sun], ["dark", "Night", Moon]] as const).map(([m, label, I]) => {
        const on = (m === "dark") === dark;
        return (
          <button key={m} type="button" role="radio" aria-checked={on} onClick={() => setMode(m)} className="relative z-10 flex h-10 items-center justify-center gap-2 rounded-[12px] text-ui font-semibold">
            {on && <motion.span layoutId="kids-daynight" className="absolute inset-0 rounded-[12px] bg-k-surface" style={{ boxShadow: "0 1px 3px rgb(var(--k-shadow) / 0.14)" }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <I className={`relative h-4 w-4 ${on ? (m === "light" ? "text-[#e0a100]" : "text-k-primary-ink") : "text-k-ink-faint"}`} />
            <span className={`relative ${on ? "text-k-ink" : "text-k-ink-soft"}`}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Stat({ icon, value, label, face }: { icon: ReactNode; value: ReactNode; label: string; face: string }) {
  return (
    <span className="inline-flex h-10 items-center gap-2 rounded-full bg-k-surface pl-1 pr-3.5 font-kid text-copy font-semibold text-k-ink" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }} title={label}>
      <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: face }}>{icon}</span>
      <span className="tabular-nums">{value}</span><span className="sr-only">{label}</span>
    </span>
  );
}

// ── Side menu (laptops) ──────────────────────────────────────────────────────

function SideMenu() {
  const ready = useBadgesReady();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { dark } = useUiTheme();
  const name = user?.full_name?.trim() || "Student";
  return (
    <aside className="fixed bottom-3 left-3 top-3 z-30 hidden w-[248px] flex-col rounded-[28px] border-[1.5px] border-k-border bg-k-surface/95 px-3.5 pb-3.5 pt-5 backdrop-blur-xl lg:flex"
      style={{ boxShadow: "var(--k-card-shadow)" }}>
      <button type="button" onClick={() => navigate("/student/home")} className="mb-6 self-start rounded-[12px] px-2.5" aria-label="Rai — Recipe AI, home">
        <RaiLogo size={34} dark={dark} />
      </button>

      <p className="mb-2 px-3 text-cap font-bold uppercase tracking-[0.14em] text-k-ink-faint">Menu</p>
      <nav aria-label="Student pages" className="flex flex-col gap-1">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className="group relative flex h-[52px] items-center gap-3 rounded-[16px] px-2.5 font-kid text-copy-lg font-semibold">
            {({ isActive }) => (
              <>
                {isActive
                  ? <motion.span layoutId="kids-nav" className="absolute inset-0 rounded-[16px]" style={{ background: `rgb(var(--k-${n.tone}-soft))` }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                  : <span aria-hidden="true" className="absolute inset-0 rounded-[16px] transition-colors group-hover:bg-k-surface-2" />}
                {isActive && <motion.span layoutId="kids-nav-bar" aria-hidden="true" className="absolute -left-3.5 top-1/2 h-7 w-[5px] -translate-y-1/2 rounded-r-full" style={{ background: `rgb(var(--k-${n.tone}))` }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] transition-colors"
                  style={isActive
                    ? { background: `rgb(var(--k-${n.tone}))`, boxShadow: `0 3px 0 rgb(var(--k-${n.tone}-lip))`, color: n.tone === "sun" || n.tone === "primary" ? "rgb(var(--brand-on))" : "#fff" }
                    : { background: `rgb(var(--k-${n.tone}-soft))`, color: `rgb(var(--k-${n.tone}-lip))` }}>
                  <n.icon className="h-[18px] w-[18px]" />
                </span>
                <span className={`relative ${isActive ? "text-k-ink" : "text-k-ink-soft group-hover:text-k-ink"}`}>{n.label}</span>
                {n.to === "/student/badges" && <ReadyDot n={ready} className="relative ml-auto" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-2.5">
        <div className="flex items-center gap-3 rounded-[18px] bg-k-primary-soft p-3">
          <AgentAvatar size={40} />
          <p className="min-w-0 text-cap font-medium leading-snug text-k-ink-soft"><b className="block font-kid text-ui font-semibold text-k-ink">Rio is here to help</b>Tap Ask Rio in any lesson.</p>
        </div>
        <DayNight />
        <div className="flex items-center gap-3 rounded-[18px] p-2" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
          <Avatar name={name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-kid text-ui font-semibold text-k-ink">{name}</p>
            <p className="truncate text-cap font-medium text-k-ink-soft">{user?.organization_name || "Student"}</p>
          </div>
          <button type="button" onClick={() => { logout(); navigate("/login"); }} aria-label="Log out" title="Log out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-k-ink-soft transition-colors hover:bg-k-coral-soft hover:text-k-coral-ink">
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
        <MadeByEigenloop dark={dark} links className="pt-1.5 text-k-ink-faint" />
      </div>
    </aside>
  );
}

// ── Top strip ────────────────────────────────────────────────────────────────

function PhoneMenu() {
  const { user, logout } = useAuth();
  const { dark } = useUiTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const name = user?.full_name?.trim() || "Student";
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative lg:hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu" className="rounded-full"><Avatar name={name} size={40} /></button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }}
            className="absolute right-0 top-full z-50 mt-2 w-60 rounded-[18px] border-[1.5px] border-k-border bg-k-surface p-2" style={{ boxShadow: "var(--k-pop-shadow)" }}>
            <div className="px-3 py-2">
              <p className="truncate font-kid font-semibold text-k-ink">{name}</p>
              <p className="truncate text-xs font-medium text-k-ink-soft">{user?.organization_name || "Student"}</p>
            </div>
            <div className="px-1 pb-2"><DayNight /></div>
            <button type="button" role="menuitem" onClick={() => { logout(); navigate("/login"); }}
              className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-copy font-semibold text-k-coral-ink hover:bg-k-coral-soft">
              <LogOut className="h-[18px] w-[18px]" /> Log out
            </button>
            <div className="mx-1 my-2 h-px bg-k-border" />
            <MadeByEigenloop dark={dark} links className="py-1.5 text-k-ink-faint" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TopStrip({ bar }: { bar?: ReactNode }) {
  const { dark } = useUiTheme();
  const stats = useMyStats();
  const now = useNow();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // Time and date in the device's own format (12- or 24-hour, day/month order), for schools everywhere.
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const date = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return (
    <header className={`sticky top-0 z-20 flex h-[68px] items-center gap-3 px-4 transition-[background,box-shadow] sm:px-8 ${scrolled ? "bg-k-bg-mid/95 shadow-[0_1px_0_rgb(var(--k-border))] backdrop-blur" : ""}`}>
      <button type="button" onClick={() => navigate("/student/home")} className="shrink-0 lg:hidden" aria-label="Rai — Recipe AI, home"><RaiLogo size={32} dark={dark} /></button>
      <p className="hidden h-10 items-center gap-2.5 rounded-full bg-k-surface pl-4 pr-4 font-kid lg:flex" role="timer" aria-label={`${time}, ${date}`}
        style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
        <span className="text-lead font-bold tabular-nums text-k-ink">{time}</span>
        <span aria-hidden="true" className="h-4 w-[1.5px] rounded-full bg-k-border" />
        <span className="text-ui font-medium text-k-ink-soft">{date}</span>
      </p>
      <div className="flex-1" />
      {bar && <span className="s-bell flex h-10 items-center rounded-full bg-k-surface px-0.5" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>{bar}</span>}
      {stats && (
        <>
          <Stat icon={<Flame className="h-4 w-4 text-white" />} face="rgb(var(--k-coral))" value={stats.streak_days} label="day streak" />
          <span className="hidden sm:inline-flex"><Stat icon={<Sparkles className="h-4 w-4 text-[#5a3b00]" />} face="rgb(var(--k-sun))" value={stats.xp_total.toLocaleString()} label="XP" /></span>
        </>
      )}
      <PhoneMenu />
    </header>
  );
}

// ── Tab bar (phones) ─────────────────────────────────────────────────────────

function TabBar() {
  const ready = useBadgesReady();
  return (
    <nav aria-label="Student pages" className="fixed inset-x-3 bottom-3 z-30 mb-[env(safe-area-inset-bottom)] rounded-[24px] border-[1.5px] border-k-border bg-k-surface/95 backdrop-blur-xl lg:hidden"
      style={{ boxShadow: "var(--k-pop-shadow)" }}>
      <div className="mx-auto grid max-w-md grid-cols-4 p-1.5">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className="relative flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-[18px]">
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="kids-tab" className="absolute inset-0 rounded-[18px]" style={{ background: `rgb(var(--k-${n.tone}-soft))` }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <n.icon className="relative h-5 w-5" style={{ color: isActive ? `rgb(var(--k-${n.tone}-lip))` : "rgb(var(--k-ink-faint))" }} />
                {n.to === "/student/badges" && <ReadyDot n={ready} className="absolute right-[18%] top-1.5 !h-[18px] !min-w-[18px] !px-1 !text-cap" />}
                <span className={`relative text-cap font-semibold ${isActive ? "text-k-ink" : "text-k-ink-soft"}`}>{n.short}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

/** A junior page: side menu (or phone bars), the top strip, and the content. */
export function KidsPage({ children, bar, wide = false }: { children: ReactNode; bar?: ReactNode; center?: ReactNode; wide?: boolean }) {
  return (
    <div className="relative min-h-screen min-h-[100dvh] bg-k-bg-mid font-kidbody text-k-ink">
      <KidsBackdrop />
      <SideMenu />
      <div className="relative lg:pl-[268px]">
        <TopStrip bar={bar} />
        <main className={`relative mx-auto w-full ${wide ? "max-w-[1360px]" : "max-w-[1120px]"} px-4 pb-32 pt-2 sm:px-8 lg:pb-16`}>{children}</main>
      </div>
      <TabBar />
    </div>
  );
}

// ── Background ───────────────────────────────────────────────────────────────

/** Behind every junior page: soft colour shapes at the edges and a faint pattern of maths
 *  doodles (+ × ÷ = and little shapes) that fades out down the page. `quiet` (lessons,
 *  MathLab, quiz) keeps the shapes but makes the doodles fainter still. */
export function KidsBackdrop({ quiet = false }: { quiet?: boolean }) {
  const line = (tone: string) => ({ stroke: `rgb(var(--k-${tone}))`, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" });
  // Doodles stay near the edges and fade towards the middle, where the content is.
  const mask = "radial-gradient(ellipse 62% 58% at 56% 44%, transparent 30%, #000 78%)";
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      <div className="absolute inset-0 bg-k-bg-mid" />
      {/* soft colour glows at the edges */}
      <div className="absolute -right-32 -top-40 h-[560px] w-[560px] rounded-full" style={{ background: "radial-gradient(circle, rgb(var(--k-primary) / 0.15), transparent 65%)" }} />
      <div className="absolute -left-40 top-[36%] h-[480px] w-[480px] rounded-full" style={{ background: "radial-gradient(circle, rgb(var(--k-sky) / 0.13), transparent 65%)" }} />
      <div className="absolute -bottom-48 right-[10%] h-[540px] w-[540px] rounded-full" style={{ background: "radial-gradient(circle, rgb(var(--k-mint) / 0.13), transparent 65%)" }} />
      <div className="absolute right-[28%] top-[8%] h-[280px] w-[280px] rounded-full" style={{ background: "radial-gradient(circle, rgb(var(--k-sun) / 0.12), transparent 65%)" }} />
      <div className="absolute bottom-[6%] left-[22%] h-[260px] w-[260px] rounded-full" style={{ background: "radial-gradient(circle, rgb(var(--k-coral) / 0.08), transparent 65%)" }} />
      {/* maths doodles, in the app's colours */}
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: quiet ? 0.12 : 0.2, WebkitMaskImage: mask, maskImage: mask }}>
        <defs>
          <pattern id="kids-doodles" width="240" height="240" patternUnits="userSpaceOnUse">
            <path d="M26 30h16M34 22v16" style={line("primary")} />
            <path d="M160 34l12 12M172 34l-12 12" style={line("coral")} />
            <circle cx="102" cy="74" r="9" style={line("sky")} />
            <path d="M28 126h18M28 134h18" style={line("mint")} />
            <path d="M128 132h18" style={line("primary")} /><circle cx="137" cy="124" r="1.6" style={{ fill: "rgb(var(--k-primary))" }} /><circle cx="137" cy="140" r="1.6" style={{ fill: "rgb(var(--k-primary))" }} />
            <path d="M196 118l11 18h-22z" style={line("sun")} />
            <rect x="66" y="182" width="16" height="16" rx="3" transform="rotate(12 74 190)" style={line("teal")} />
            <path d="M156 192c6-8 12 8 18 0s12 8 18 0" style={line("sky")} />
            <path d="M22 206l8-8 8 8" style={line("coral")} />
            <path d="M214 214h12M220 208v12" style={line("mint")} />
            <path d="M92 18l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" style={line("sun")} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#kids-doodles)" />
      </svg>
    </div>
  );
}
