// The one page frame for the student's own pages, in every look (junior, middle,
// senior). The layout is the same everywhere; only the colours, type and
// backdrop come from the look:
//   top left      the Rai logo on a floating pill (home);
//   top right     teacher notes, the student's photo (opens profile settings) and
//                 log out (streak, XP and badges are in the home's Keep going box);
//   bottom right  "A product of EigenLoop Ai" and the privacy and legal links.
// There is no side menu or tab bar: everything is one tap from the top right.
// Light and dark mode live in the profile settings.
import { ArrowLeft, Award, BarChart3, House, LogOut, UserRound } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getStudentBadges, resolveStudentId } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { useUiTheme, type UiKind } from "@/theme/UiTheme";
import { EigenloopLogo } from "@/ui/brand/Eigenloop";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { KidsBackdrop } from "@/ui/kids/Shell";
import { MiddleBackdrop } from "@/ui/middle/Backdrop";
import { SeniorBackdrop } from "@/ui/senior/Backdrop";

/** Each look's floating pill: the same shape, the look's own edge. */
const PILL: Record<UiKind, { className: string; style?: CSSProperties }> = {
  junior: { className: "border-[1.5px] border-k-border bg-k-surface/95 backdrop-blur", style: { boxShadow: "var(--k-card-shadow)" } },
  middle: { className: "border-[2.5px] border-[rgb(var(--m-line))] bg-k-surface", style: { boxShadow: "4px 4px 0 rgb(var(--m-shadow))" } },
  senior: { className: "border border-k-border bg-k-surface/85 backdrop-blur-xl", style: { boxShadow: "var(--k-card-shadow)" } },
};

/** Badges earned, and how many of those are ready to collect (rechecked on each page change). */
export function useBadgeCounts() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const { pathname } = useLocation();
  const [c, setC] = useState<{ earned: number; ready: number } | null>(null);
  useEffect(() => {
    if (user?.role !== "student") return;
    let live = true;
    getStudentBadges(sid).then((b) => live && setC({ earned: b.filter((x) => x.earned).length, ready: b.filter((x) => x.earned && !x.claimed).length })).catch(() => null);
    return () => { live = false; };
  }, [sid, user?.role, pathname]);
  return c;
}

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-kid font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.44, background: "rgb(var(--k-primary))" }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function TopBar({ bar }: { bar?: ReactNode }) {
  const { user, logout } = useAuth();
  const { kind: k, dark } = useUiTheme();
  const kind: UiKind = k ?? "junior";
  const pill = PILL[kind];
  const navigate = useNavigate();
  const isStudent = user?.role === "student";
  const name = user?.full_name?.trim() || "Student";
  return (
    <header className="pointer-events-none sticky top-0 z-30 flex items-center justify-between gap-3 px-3 pt-3 sm:px-6 sm:pt-4">
      <Link to={isStudent ? "/student/home" : "/admin"} aria-label="Rai — Recipe AI, home"
        className={`pointer-events-auto flex h-12 shrink-0 items-center rounded-full px-4 sm:h-14 sm:px-6 ${pill.className}`} style={pill.style}>
        <RaiLogo size={34} tagline={false} dark={dark} />
      </Link>

      {/* Each item floats on its own pill, in the look's style. */}
      <div className="pointer-events-auto flex min-w-0 items-center gap-2 sm:gap-2.5">
        {bar && <span className={`s-bell flex h-12 items-center rounded-full px-1 sm:h-14 sm:px-1.5 ${pill.className}`} style={pill.style}>{bar}</span>}
        <Link to={isStudent ? "/student/profile" : "/admin"} className={`flex h-12 items-center gap-2 rounded-full pl-1.5 pr-1.5 transition-transform hover:-translate-y-0.5 sm:h-14 sm:pl-2 md:pr-4 ${pill.className}`} style={pill.style}
          title="Profile and settings" aria-label="Profile and settings">
          <Avatar name={name} />
          <span className="hidden max-w-[120px] truncate font-kid text-ui font-semibold text-k-ink md:block">{name.split(" ")[0]}</span>
        </Link>
        <button type="button" onClick={() => { logout(); navigate("/login"); }} aria-label="Log out" title="Log out"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-k-ink-soft transition-colors hover:text-k-coral-ink sm:h-14 sm:w-14 ${pill.className}`} style={pill.style}>
          <LogOut className="h-[18px] w-[18px]" />
        </button>
      </div>
    </header>
  );
}

/** On every page but home: where you are, and the other pages one tap away. */
const PAGES = [
  { to: "/student/home", label: "Home", icon: House },
  { to: "/student/progress", label: "My progress", icon: BarChart3 },
  { to: "/student/badges", label: "Badges", icon: Award },
  { to: "/student/profile", label: "Profile", icon: UserRound },
];

function PageLinks() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  if (user?.role !== "student" || pathname === "/student/home" || !PAGES.some((p) => pathname.startsWith(p.to))) return null;
  return (
    <nav aria-label="Student pages" className="k-noscroll -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {PAGES.map((p) => {
        const on = pathname.startsWith(p.to);
        return (
          <Link key={p.to} to={p.to} aria-current={on ? "page" : undefined}
            className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 font-kid text-ui font-semibold transition-colors ${on ? "bg-k-primary text-k-on-primary" : "bg-k-surface text-k-ink-soft hover:text-k-ink"}`}
            style={on ? undefined : { boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
            {p.to === "/student/home" ? <ArrowLeft className="h-4 w-4" /> : <p.icon className="h-4 w-4" />}{p.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Footer() {
  const { dark } = useUiTheme();
  return (
    <footer className="relative z-10 mt-auto flex flex-wrap items-center justify-end gap-x-5 gap-y-2 px-4 pb-5 pt-8 text-cap text-k-ink-soft sm:px-8">
      <span className="inline-flex items-center gap-3">
        <RaiLogo size={24} tagline={false} dark={dark} />
        <span aria-hidden="true" className="h-5 w-px bg-k-border" />
        <span className="text-cap font-semibold uppercase tracking-[0.14em]">A product of</span>
        <EigenloopLogo width={96} dark={dark} />
      </span>
      <nav aria-label="Privacy and legal" className="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-semibold">
        <Link to="/help" className="hover:text-k-ink hover:underline">Help</Link>
        <Link to="/legal/privacy" className="hover:text-k-ink hover:underline">Privacy</Link>
        <Link to="/legal/children" className="hover:text-k-ink hover:underline">For students</Link>
        <Link to="/legal/terms" className="hover:text-k-ink hover:underline">Terms</Link>
        <Link to="/legal" className="hover:text-k-ink hover:underline">Our promise</Link>
      </nav>
    </footer>
  );
}

function Backdrop({ kind }: { kind: UiKind }) {
  if (kind === "middle") return <MiddleBackdrop />;
  if (kind === "senior") return <SeniorBackdrop />;
  return <KidsBackdrop />;
}

export function StudentFrame({ children, bar, wide = false }: { children: ReactNode; bar?: ReactNode; center?: ReactNode; wide?: boolean }) {
  const kind: UiKind = useUiTheme().kind ?? "junior";
  return (
    <div className="relative flex min-h-screen min-h-[100dvh] flex-col bg-k-bg-mid font-kidbody text-k-ink">
      <Backdrop kind={kind} />
      <TopBar bar={bar} />
      <main className={`relative z-10 mx-auto w-full ${wide ? "max-w-[1320px]" : "max-w-[1120px]"} px-4 pb-8 pt-5 sm:px-8 sm:pt-7`}><PageLinks />{children}</main>
      <Footer />
    </div>
  );
}
