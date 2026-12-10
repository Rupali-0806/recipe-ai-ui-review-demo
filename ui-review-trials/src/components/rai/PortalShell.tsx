// One frame for the teacher, parent, school-admin and super-admin portals, in the
// Junior look (grades 5–6, bright and clean — theme/staff.css maps every staff
// page's colours to it), with its own light / dark / automatic switch.
//   Laptops: a white floating menu on the left — the Rai logo and the portal's
//            name, a "Menu" label, each page as a row with a coloured icon tile
//            (the open page gets a tinted row and an accent bar, and counts show
//            as small bubbles), then the Day / Night / Auto switch, the signed-in
//            person with Profile and Log out, and the company credit.
//   Phones:  a floating top bar (menu button, logo, avatar) and the same menu
//            sliding in from the left.
// The page sits on the Junior doodle background. Pages and their controls are
// unchanged; only the frame and the colours differ.
import { AnimatePresence, motion } from "framer-motion";
import { Laptop, LogOut, Menu, Moon, Sun, UserRound, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { usePrefersDark } from "@/hooks/usePrefersDark";
import { MadeByEigenloop } from "@/ui/brand/Eigenloop";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { KidsBackdrop } from "@/ui/kids/Shell";
import { Avatar, ToastHost } from "./ui";

export type PortalNavItem = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
  end?: boolean;
  badge?: number;
};

type Tone = "primary" | "mint" | "sun" | "sky" | "coral" | "teal";
const TONES: Tone[] = ["primary", "mint", "sun", "sky", "coral", "teal"];
const tone = (t: Tone, part: "" | "-soft" | "-lip" | "-ink" = "") => `rgb(var(--k-${t}${part}))`;

// ── Light / dark / automatic, remembered on this device ──────────────────────

type Mode = "light" | "dark" | "system";
const MODE_KEY = "rai:staff:theme";

function useStaffMode() {
  const system = usePrefersDark();
  const [mode, setMode] = useState<Mode>(() => {
    try { const m = localStorage.getItem(MODE_KEY); return m === "light" || m === "dark" || m === "system" ? m : "system"; } catch { return "system"; }
  });
  useEffect(() => { try { localStorage.setItem(MODE_KEY, mode); } catch { /* private window */ } }, [mode]);
  return { mode, setMode, dark: mode === "dark" || (mode === "system" && system) };
}

function ModeSwitch({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  const opts: { id: Mode; label: string; icon: LucideIcon }[] = [
    { id: "light", label: "Day", icon: Sun }, { id: "dark", label: "Night", icon: Moon }, { id: "system", label: "Auto", icon: Laptop },
  ];
  return (
    <div className="grid grid-cols-3 gap-1 rounded-[16px] bg-k-surface-2 p-1" role="radiogroup" aria-label="Light or dark">
      {opts.map((o) => {
        const on = o.id === mode;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => setMode(o.id)}
            className="relative flex h-9 items-center justify-center gap-1.5 rounded-[12px] text-cap font-semibold">
            {on && <motion.span layoutId="staff-mode" className="absolute inset-0 rounded-[12px] bg-k-surface" style={{ boxShadow: "0 1px 3px rgb(var(--k-shadow) / 0.14)" }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <o.icon className={`relative h-3.5 w-3.5 ${on ? (o.id === "light" ? "text-[#e0a100]" : "text-k-primary-ink") : "text-k-ink-faint"}`} />
            <span className={`relative ${on ? "text-k-ink" : "text-k-ink-soft"}`}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── The menu ─────────────────────────────────────────────────────────────────

function NavRows({ nav, label, onPick, layoutKey }: { nav: PortalNavItem[]; label: string; onPick: () => void; layoutKey: string }) {
  return (
    <nav aria-label={`${label} navigation`} className="flex flex-col gap-1">
      {nav.map((item, i) => {
        const t = TONES[i % TONES.length];
        return (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={onPick}
            className="group relative flex h-[50px] items-center gap-3 rounded-[16px] px-2.5 font-kid text-copy font-semibold">
            {({ isActive }) => (
              <>
                {isActive
                  ? <motion.span layoutId={`${layoutKey}-row`} className="absolute inset-0 rounded-[16px]" style={{ background: tone(t, "-soft") }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                  : <span aria-hidden="true" className="absolute inset-0 rounded-[16px] transition-colors group-hover:bg-k-surface-2" />}
                {isActive && <motion.span layoutId={`${layoutKey}-bar`} aria-hidden="true" className="absolute -left-3.5 top-1/2 h-7 w-[5px] -translate-y-1/2 rounded-r-full" style={{ background: tone(t) }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] transition-colors"
                  style={isActive ? { background: tone(t), boxShadow: `0 3px 0 ${tone(t, "-lip")}`, color: t === "sun" || t === "primary" ? "rgb(var(--brand-on))" : "#fff" } : { background: tone(t, "-soft"), color: tone(t, "-lip") }}>
                  <item.icon className="h-[18px] w-[18px]" />
                </span>
                <span className={`relative flex-1 truncate ${isActive ? "text-k-ink" : "text-k-ink-soft group-hover:text-k-ink"}`}>{item.label}</span>
                {!!item.badge && (
                  <span className="relative flex h-6 min-w-6 items-center justify-center rounded-full bg-k-coral px-1.5 text-cap font-bold text-white">{item.badge}</span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function MenuPanel({ portalLabel, nav, profileTo, dark, mode, setMode, onPick, layoutKey }: {
  portalLabel: string; nav: PortalNavItem[]; profileTo: string; dark: boolean; mode: Mode; setMode: (m: Mode) => void; onPick: () => void; layoutKey: string;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const name = user?.full_name ?? "Signed in";
  const sub = user?.organization_name ?? (user?.role === "super_admin" ? "All schools" : "");
  return (
    <>
      <div className="mb-6 flex items-center gap-3 px-2.5">
        <RaiLogo size={32} tagline={false} dark={dark} />
        <span className="rounded-full bg-k-primary-soft px-2.5 py-1 text-cap font-bold uppercase tracking-[0.1em] text-k-primary-ink">{portalLabel}</span>
      </div>
      <p className="mb-2 px-3 text-cap font-bold uppercase tracking-[0.14em] text-k-ink-faint">Menu</p>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <NavRows nav={nav} label={portalLabel} onPick={onPick} layoutKey={layoutKey} />
      </div>
      <div className="mt-4 flex flex-col gap-2.5">
        <ModeSwitch mode={mode} setMode={setMode} />
        <div className="flex items-center gap-3 rounded-[18px] p-2" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
          <Avatar name={name} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-kid text-ui font-semibold text-k-ink">{name}</p>
            <p className="truncate text-cap font-medium text-k-ink-soft">{sub || portalLabel}</p>
          </div>
          <button type="button" onClick={() => { onPick(); navigate(profileTo); }} aria-label="Profile" title="Profile"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-k-ink-soft transition-colors hover:bg-k-surface-2 hover:text-k-ink">
            <UserRound className="h-[18px] w-[18px]" />
          </button>
          <button type="button" onClick={() => { logout(); navigate("/login"); }} aria-label="Log out" title="Log out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-k-ink-soft transition-colors hover:bg-k-coral-soft hover:text-k-coral-ink">
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
        <MadeByEigenloop links dark={dark} width={104} className="pt-1 text-k-ink-faint" />
      </div>
    </>
  );
}

// ── The frame ────────────────────────────────────────────────────────────────

export function PortalShell({ portalLabel, nav, profileTo, children }: {
  portalLabel: string;
  nav: PortalNavItem[];
  profileTo: string;
  /** Rendered instead of <Outlet/> when given. */
  children?: ReactNode;
}) {
  const { user } = useAuth();
  const { mode, setMode, dark } = useStaffMode();
  const [open, setOpen] = useState(false);
  const name = user?.full_name ?? "Signed in";
  const panel = "border-[1.5px] border-k-border bg-k-surface/95 backdrop-blur-xl";

  return (
    <ToastHost>
      <div className={`k-scope rai-staff ${dark ? "k-scope-dark" : ""} relative min-h-screen`}>
        <KidsBackdrop quiet />

        {/* Laptops: the floating menu */}
        <aside className={`fixed bottom-3 left-3 top-3 z-20 hidden w-[256px] flex-col rounded-[28px] px-3.5 pb-3.5 pt-5 lg:flex ${panel}`} style={{ boxShadow: "var(--k-card-shadow)" }}>
          <MenuPanel portalLabel={portalLabel} nav={nav} profileTo={profileTo} dark={dark} mode={mode} setMode={setMode} onPick={() => undefined} layoutKey="side" />
        </aside>

        {/* Phones: a floating top bar and a slide-in menu */}
        <header className="sticky top-0 z-30 px-3 pt-3 lg:hidden">
          <div className={`flex h-14 items-center justify-between gap-3 rounded-full px-2 ${panel}`} style={{ boxShadow: "var(--k-card-shadow)" }}>
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-full bg-k-surface-2 text-k-ink">
              <Menu className="h-5 w-5" />
            </button>
            <RaiLogo size={26} tagline={false} dark={dark} />
            <Avatar name={name} size={38} />
          </div>
        </header>
        <AnimatePresence>
          {open && (
            <>
              <motion.div className="fixed inset-0 z-40 lg:hidden" style={{ background: "rgb(var(--k-shadow) / 0.35)" }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
              <motion.aside className="fixed bottom-3 left-3 top-3 z-50 flex w-[280px] flex-col rounded-[28px] border-[1.5px] border-k-border bg-k-surface px-3.5 pb-3.5 pt-5 lg:hidden"
                style={{ boxShadow: "var(--k-pop-shadow)" }}
                initial={{ x: "-110%" }} animate={{ x: 0 }} exit={{ x: "-110%" }} transition={{ type: "tween", duration: 0.22 }}>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-k-ink-soft hover:bg-k-surface-2">
                  <X className="h-5 w-5" />
                </button>
                <MenuPanel portalLabel={portalLabel} nav={nav} profileTo={profileTo} dark={dark} mode={mode} setMode={setMode} onPick={() => setOpen(false)} layoutKey="drawer" />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="relative z-10 px-4 py-6 sm:px-6 lg:py-8 lg:pl-[284px] lg:pr-8">
          <div className="mx-auto w-full max-w-[1240px]">{children ?? <Outlet />}</div>
        </main>
      </div>
    </ToastHost>
  );
}
