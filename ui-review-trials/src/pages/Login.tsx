import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle, ArrowRight, Check, CircleSlash, Eye, EyeOff, Lock, ShieldCheck, Sparkles, User,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { RaiLoader } from "@/components/ui/RaiLoader";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { EigenloopLogo } from "@/ui/brand/Eigenloop";
import { canDraw3D, Rio } from "@/ui/junior/Rio";

// three.js lives in its own chunk. Start fetching it (the campus and the gum Rio) the moment this page's code loads,
// not when the scene first renders, so both are ready almost as soon as the page is.
const SchoolCampus3D = lazy(() => import("@/ui/three/SchoolCampus3D"));
if (typeof window !== "undefined" && canDraw3D()) { void import("@/ui/three/Rio3D"); void import("@/ui/three/SchoolCampus3D"); }

const REMEMBER_KEY = "recipeai_remembered_username";

const INK = "var(--rai-ink)";
const SOFT = "var(--rai-ink-soft)";
const ORANGE = "rgb(var(--brand-lip))";
const PAGE = "#ffffff";
const FONT = { fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif' };
/** A drafting grid over the whole page: white paper, faint purple lines (the logo's purple), whatever PAGE is in
 *  public/brand.js): fine lines every 24px, a stronger line every 120px. Fixed to the window, so it never shifts. */
const FINE = "rgb(75 92 247 / 0.07)";
const BOLD = "rgb(75 92 247 / 0.15)";
const GRID: CSSProperties = {
  backgroundImage: [
    `linear-gradient(to right, ${BOLD} 1px, transparent 1px)`, `linear-gradient(to bottom, ${BOLD} 1px, transparent 1px)`,
    `linear-gradient(to right, ${FINE} 1px, transparent 1px)`, `linear-gradient(to bottom, ${FINE} 1px, transparent 1px)`,
  ].join(", "),
  backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
  backgroundAttachment: "fixed",
};
/** The card is deep ink: its own text colours, so every form piece below (which reads the --rai-* tokens) follows. */
const NIGHT: CSSProperties = {
  ["--rai-ink" as string]: "#f7f1e8", ["--rai-ink-soft" as string]: "rgba(247,241,232,0.7)", ["--rai-ink-faint" as string]: "rgba(247,241,232,0.48)",
  ["--rai-card" as string]: "#1c1626", ["--rai-card-line" as string]: "rgba(255,255,255,0.1)", ["--rai-tile" as string]: "rgba(255,255,255,0.06)",
  ["--rai-tab-on" as string]: "rgba(255,255,255,0.14)", ["--rai-tint" as string]: "rgb(var(--brand) / 0.18)", ["--rai-link" as string]: "rgb(var(--brand-d-ink))",
  ["--rai-blush" as string]: "#41191f", ["--rai-blush-ink" as string]: "#ffb4ab",
  color: "var(--rai-ink)",
};

// ── Form pieces ──────────────────────────────────────────────────────────────

function Field({ label, icon: Icon, children, trailing, hint }: { label: string; icon: typeof User; children: ReactNode; trailing?: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-meta font-semibold" style={{ color: INK }}>{label}</span>
        {hint}
      </span>
      <span className="group flex h-[52px] items-center gap-3 rounded-[15px] border-[1.5px] bg-[var(--rai-tile)] px-4 transition-[border-color,box-shadow,background-color] hover:border-[rgb(255_255_255/0.2)] focus-within:border-[rgb(var(--brand))] focus-within:shadow-[0_0_0_4px_rgb(var(--brand)/0.22)]"
        style={{ borderColor: "var(--rai-card-line)" }}>
        <Icon className="h-[18px] w-[18px] shrink-0 text-[var(--rai-ink-faint)] transition-colors group-focus-within:text-[rgb(var(--brand-d))]" />
        {children}
        {trailing}
      </span>
    </label>
  );
}

const inputCls = "h-full w-full min-w-0 bg-transparent text-copy font-medium text-[var(--rai-ink)] outline-none placeholder:font-normal placeholder:text-[var(--rai-ink-faint)] [&:-webkit-autofill]:[-webkit-text-fill-color:var(--rai-ink)] [&:-webkit-autofill]:[transition:background-color_9999s]";

function PrimaryButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={busy}
      className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-[15px] bg-[rgb(var(--brand))] text-copy-lg font-bold text-[rgb(var(--brand-on))] transition-[filter,transform] hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
      style={{ boxShadow: "0 14px 30px -12px rgb(var(--brand) / 0.75), inset 0 1px 0 rgb(255 255 255 / 0.25)" }}>
      {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-[rgb(var(--brand-on)/0.3)] border-t-[rgb(var(--brand-on))]" aria-label="Please wait" /> : children}
    </button>
  );
}

function Tick({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer select-none items-start gap-3 text-meta leading-snug" style={{ color: INK }}>
      <span className={`mt-[1px] flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-[6px] border-[1.5px] transition-colors ${checked ? "border-[rgb(var(--brand))] bg-[rgb(var(--brand))]" : "border-[rgb(255_255_255/0.25)] bg-transparent"}`}>
        {checked && <Check className="h-3.5 w-3.5 text-[rgb(var(--brand-on))]" strokeWidth={3.2} />}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span>{children}</span>
    </label>
  );
}


// ── The headline ─────────────────────────────────────────────────────────────

/** The headline, set apart from the rest of the page in DM Sans: soft and modern, bold and tightly set.
 *  "Think it. Try it." in ink, "Teach the computer." in the primary's colour. */
const DISPLAY = { fontFamily: '"DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif' };
function Headline({ small = false }: { small?: boolean }) {
  return (
    <h1 className={`font-bold tracking-[-0.05em] ${small ? "text-h3 leading-[1.02] sm:text-h2" : "text-[clamp(46px,7vh,82px)] leading-[0.95]"}`} style={DISPLAY}>
      Think it. Try it.<br />
      <span style={{ color: ORANGE }}>Teach the computer.</span>
    </h1>
  );
}

// ── The tour ─────────────────────────────────────────────────────────────────

/** The learning journey, as on the campus (ui/three/SchoolCampus3D): the tour's four stops. */
const JOURNEY = [
  { title: "Curiosity", sub: "Ask questions about the world", color: "#EF8A92" },
  { title: "Computational Thinking", sub: "Patterns, steps and algorithms", color: "#4FAF80" },
  { title: "AI Foundations", sub: "How AI learns from data", color: "#5B6EE8" },
  { title: "Future-ready", sub: "Skills for what comes next", color: "#9A86E6" },
];
const STOP_MS = 5200;

/** The tour's control: four segments that fill like story slides (the one playing fills over its time), and the
 *  stop being shown named in full. Tapping a segment flies to that building. */
function Tour({ lit, onPick }: { lit: number; onPick: (i: number) => void }) {
  const j = JOURNEY[lit];
  return (
    <div className="w-full max-w-[560px]">
      <div className="mb-3 flex items-end gap-3">
        <span className="font-mono text-h5 font-bold leading-none tabular-nums" style={{ color: j.color }}>{String(lit + 1).padStart(2, "0")}</span>
        <AnimatePresence mode="wait">
          <motion.div key={lit} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <p className="text-copy-lg font-extrabold leading-tight tracking-[-0.02em]" style={{ color: INK }}>{j.title}</p>
            <p className="text-meta font-medium" style={{ color: SOFT }}>{j.sub}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div role="group" aria-label="Tour the campus: the learning journey" className="grid grid-cols-4 gap-2">
        {JOURNEY.map((s, i) => (
          <button key={s.title} type="button" onClick={() => onPick(i)} aria-pressed={i === lit} aria-label={`${i + 1}. ${s.title}`}
            className="group py-2">
            <span className="block h-[5px] overflow-hidden rounded-full transition-[height] group-hover:h-[7px]" style={{ background: BOLD }}>
              {i < lit && <span className="block h-full w-full rounded-full" style={{ background: s.color }} />}
              {i === lit && (
                <motion.span key={`fill-${lit}`} className="block h-full rounded-full" style={{ background: s.color }}
                  initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: STOP_MS / 1000, ease: "linear" }} />
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Phones and tablets: the headline beside a small Rio, above the card. */
function SceneBand() {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 lg:hidden [@media(max-height:680px)]:hidden">
      <div className="min-w-0"><Headline small /></div>
      <div aria-hidden="true" className="-my-3 -mr-2 shrink-0"><Rio variant="gum" mood="wave" size={104} dark={false} /></div>
    </div>
  );
}

// ── The promise and the links ────────────────────────────────────────────────

const PROMISE = [
  { icon: ShieldCheck, text: "Private by design" },
  { icon: CircleSlash, text: "No ads, no selling data" },
  { icon: Sparkles, text: "No AI training on student questions" },
];

const FOOT_LINKS = [
  { to: "/help", label: "Help" },
  { to: "/legal/privacy", label: "Privacy" },
  { to: "/legal/children", label: "For students" },
  { to: "/legal/ai", label: "AI transparency" },
  { to: "/legal/terms", label: "Terms" },
  { to: "/legal", label: "All policies" },
];

function Credit({ width = 96 }: { width?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="text-cap font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--rai-ink-faint)" }}>A product of</span>
      <EigenloopLogo width={width} dark={false} />
    </span>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────

export function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [busy, setBusy]         = useState(false);
  // The tour: the stop being shown, and a stop the student picked.
  const three = useMemo(canDraw3D, []);
  const [lit, setLit] = useState(0);
  const [pick, setPick] = useState<number | undefined>(undefined);

  const { login, user, loading: authLoading } = useAuth();
  // The sign-in page is always light (no .rai-auto, so the --rai-* tokens keep their light values).
  const dark = false;
  const navigate = useNavigate();

  // Prefill from a previously "remembered" sign-in, if any.
  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) { setUsername(saved); setRemember(true); }
  }, []);

  useEffect(() => {
    if (!user) return;
    const destination = user.role === "parent" ? "/parent" : user.role === "school_admin" ? "/school-admin" : "/student/home";
    navigate(destination, { replace: true });
  }, [user, navigate]);

  if (authLoading) return <RaiLoader screen />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() && !password) { setError("Please enter your username and password."); return; }
    if (!username.trim()) { setError("Please enter your username."); return; }
    if (!password) { setError("Please enter your password."); return; }
    setBusy(true);
    if (remember) localStorage.setItem(REMEMBER_KEY, username.trim());
    else localStorage.removeItem(REMEMBER_KEY);
    try { await login(username.trim(), password); }
    catch (err) { setError(err instanceof Error ? err.message : "Login failed"); }
    finally { setBusy(false); }
  };

  const errorNote = (
    <AnimatePresence>
      {error && (
        <motion.p role="alert" className="flex items-start gap-2.5 rounded-[12px] bg-[var(--rai-blush)] px-3.5 py-2.5 text-meta font-medium text-[var(--rai-blush-ink)]"
          initial={{ opacity: 0, y: -6, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
          <AlertCircle className="mt-[1px] h-[18px] w-[18px] shrink-0" />{error}
        </motion.p>
      )}
    </AnimatePresence>
  );
  const fade = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <div className="relative h-screen h-[100dvh] overflow-hidden" style={{ ...FONT, colorScheme: "light", color: INK, backgroundColor: PAGE, ...GRID }}>
      {/* Behind everything: the campus, full bleed, left of centre, touring itself. Wide screens only. */}
      <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block"
        initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}>
        {/* A warm pool of light where the campus stands. */}
        <div className="absolute inset-0" style={{ background: "radial-gradient(36% 42% at 34% 60%, rgb(var(--brand-soft)) 0%, rgb(var(--brand-soft) / 0.5) 45%, transparent 75%)" }} />
        {three && (
          <Suspense fallback={null}>
            <SchoolCampus3D className="absolute inset-0" step={pick} onStep={setLit} tour label={false} every={STOP_MS}
              framing={{ margin: 0.6, shiftX: 0.16, shiftY: 0.08 }} />
          </Suspense>
        )}
      </motion.div>
      {/* A soft vignette at the edges, so the eye settles on the scene and the card. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(130% 100% at 40% 50%, transparent 55%, rgb(75 92 247 / 0.07) 100%)" }} />

      <div className="relative flex h-full flex-col">
        {/* Top bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-4 sm:px-8 lg:px-12 lg:py-6 [@media(max-height:820px)]:lg:py-4">
          <div className="flex min-w-0 items-center gap-4">
            <RaiLogo size={38} tagline={false} dark={dark} />
            <span aria-hidden="true" className="hidden h-7 w-px md:block" style={{ background: BOLD }} />
            <span className="hidden truncate text-ui font-medium italic md:block" style={{ color: SOFT }}>A better blend for the AI generation</span>
          </div>
          <Link to="/legal" className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--rai-card)]/90 px-4 text-meta font-semibold backdrop-blur transition-shadow hover:shadow-md"
            style={{ boxShadow: `inset 0 0 0 1px ${BOLD}` }}>
            <ShieldCheck className="h-4 w-4" style={{ color: ORANGE }} /> <span className="hidden sm:inline">Privacy and safety</span><span className="sm:hidden">Privacy</span>
          </Link>
        </header>

        <main className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-4 px-4 pb-2 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-1 lg:gap-10 lg:px-12 lg:pb-0">
          {/* Left: the title over the scene, and the tour at the bottom. */}
          <section aria-label="About Rai" className="pointer-events-none hidden min-h-0 flex-col justify-between pb-5 lg:flex">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
              <Headline />
              <p className="mt-4 max-w-[420px] text-copy-lg leading-relaxed [@media(max-height:940px)]:hidden" style={{ color: SOFT }}>
                Computational thinking and AI for Grades 5 to 10, explained step by step by a friendly guide called Rio.
              </p>
            </motion.div>
            <motion.div className="pointer-events-auto" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.5 }}>
              {three && <Tour lit={lit} onPick={setPick} />}
            </motion.div>
          </section>
          <SceneBand />

          {/* Right: the sign-in card, in deep ink; it scrolls inside itself only if the window is very short. */}
          <div className="flex min-h-0 items-start lg:w-[440px] lg:items-center">
            <div className="relative flex max-h-full min-h-0 w-full flex-col lg:pt-10 [@media(max-height:820px)]:lg:pt-6">
              {/* Rio perches on the card's top edge, waving hello. */}
              <div aria-hidden="true" className="pointer-events-none absolute -top-[24px] right-5 z-10 hidden lg:block [@media(max-height:760px)]:!hidden"><Rio variant="gum" mood="wave" size={108} dark /></div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="relative min-h-0 w-full overflow-y-auto overscroll-contain rounded-[30px] p-6 sm:p-8 [@media(max-height:760px)]:sm:p-6"
                style={{ ...NIGHT, background: "radial-gradient(120% 60% at 85% 0%, rgb(var(--brand) / 0.22), transparent 60%), #1c1626",
                  boxShadow: "0 60px 110px -50px rgb(40 20 0 / 0.75), 0 0 0 1px rgb(255 255 255 / 0.06) inset" }}>
                <motion.form key="login" onSubmit={onSubmit} className="space-y-4" noValidate {...fade}>
                  <div className="mb-5">
                    <h2 className="text-h3 font-extrabold leading-[1.05] tracking-[-0.035em]">Reviewer sign-in</h2>
                    <p className="mt-1.5 text-ui" style={{ color: SOFT }}>Sign in with your student, parent, or school demo account.</p>
                  </div>

                  <Field label="Username" icon={User}>
                    <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Your username" autoComplete="username" autoCapitalize="none" spellCheck={false} className={inputCls} />
                  </Field>
                  <Field label="Password" icon={Lock}
                    trailing={
                      <button type="button" onClick={() => setShowPw((v) => !v)} className="-mr-1.5 shrink-0 rounded-[8px] p-1.5 text-[var(--rai-ink-faint)] transition-colors hover:bg-[var(--rai-tile)] hover:text-[var(--rai-ink)]"
                        aria-label={showPw ? "Hide password" : "Show password"}>
                        {showPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    }>
                    <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password" autoComplete="current-password" className={inputCls} />
                  </Field>

                  <Tick checked={remember} onChange={setRemember}>Remember my username</Tick>

                  {errorNote}

                  <PrimaryButton busy={busy}>Sign in <ArrowRight className="h-[18px] w-[18px] transition-transform group-hover:translate-x-0.5" /></PrimaryButton>

                </motion.form>
              </motion.div>
            </div>
          </div>
        </main>

        {/* One line: the promise, the legal links and the company credit. */}
        <footer className="flex shrink-0 flex-col items-center gap-2 px-4 py-3 text-cap sm:px-8 lg:flex-row lg:justify-between lg:gap-6 lg:px-12 lg:py-4">
          <Link to="/legal/promise" className="hidden items-center gap-x-4 font-semibold lg:flex" style={{ color: INK }}>
            {PROMISE.map((p, i) => (
              <span key={p.text} className={`items-center gap-1.5 whitespace-nowrap ${i === 2 ? "hidden 2xl:inline-flex" : "inline-flex"}`}>
                <span className="flex h-5 w-5 items-center justify-center rounded-full" style={{ background: "rgb(var(--brand-soft))" }}><p.icon className="h-3 w-3" style={{ color: ORANGE }} /></span>{p.text}
              </span>
            ))}
          </Link>
          <nav aria-label="Privacy and legal" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-medium" style={{ color: SOFT }}>
            {FOOT_LINKS.map((l) => <Link key={l.to} to={l.to} className="hover:text-[var(--rai-ink)] hover:underline">{l.label}</Link>)}
            <span className="hidden h-4 w-px xl:block" style={{ background: BOLD }} aria-hidden="true" />
            <span className="lg:hidden xl:inline-flex"><Credit /></span>
          </nav>
        </footer>
      </div>
    </div>
  );
}
