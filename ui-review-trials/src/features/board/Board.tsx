// Draws one board visual (see types.ts) on the explanation canvas, revealing it
// step by step as the narration goes. The item being talked about comes into
// focus: everything else dims, and a hand-drawn marker loop circles it, the way
// a teacher circles something on a whiteboard. Numbers in the working count up.
// Pictures are the board's SVG drawings (icons.tsx) when a visual names an
// `icon`, else the app's 3D illustrations (public/tools/shared/emoji).
// Inside <BoardBig> (a full-screen board) everything is drawn larger.
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BoardIcon, hasIcon } from "./icons";
import { Scenery } from "./Scenery";
import type { BoardVisual, CompareSide, Pic as PicT } from "./types";

const BigCtx = createContext(false);
/** Draws the board visuals inside it at full-screen size. */
export function BoardBig({ children }: { children: ReactNode }) {
  return <BigCtx.Provider value={true}>{children}</BigCtx.Provider>;
}
const useBig = () => useContext(BigCtx);

const INK = "#1F2440";
const SOFT = "rgba(31,36,64,0.62)";
const VIOLET = "#7d6fea";
const BLUE = "#5B6EE8";
const MARKER = "#f29b38";
const GROUP = ["#7d6fea", "#f08a5d"];
const GROUP_SOFT = ["rgba(125,111,234,0.12)", "rgba(240,138,93,0.12)"];
const ease = [0.22, 1, 0.36, 1] as const;

// ── 3D pictures ──────────────────────────────────────────────────────────────

const codeOf = (e: string) => [...e].filter((c) => c !== "️").map((c) => c.codePointAt(0)!.toString(16)).join("-");

/** An emoji drawn as its 3D illustration (plain emoji if there is none). */
export function Emoji3D({ e, size = 40, className = "", style }: { e?: string; size?: number; className?: string; style?: CSSProperties }) {
  const [bad, setBad] = useState(false);
  if (!e) return null;
  if (bad) return <span className={className} style={{ fontSize: size * 0.9, lineHeight: 1, ...style }} aria-hidden="true">{e}</span>;
  return (
    <img src={`/tools/shared/emoji/${codeOf(e)}.webp`} alt="" aria-hidden="true" draggable={false} onError={() => setBad(true)}
      className={className} style={{ width: size, height: size, objectFit: "contain", filter: "drop-shadow(0 6px 6px rgba(48,36,110,0.22))", ...style }} />
  );
}

/** A visual's picture: its SVG drawing if it names one, else its emoji. */
export function Pic({ p, size = 40, className, style }: { p?: PicT; size?: number; className?: string; style?: CSSProperties }) {
  if (!p) return null;
  if (hasIcon(p.icon)) return <BoardIcon name={p.icon} size={size} className={className} style={style} />;
  return <Emoji3D e={p.emoji} size={size} className={className} style={style} />;
}
const hasPic = (p?: PicT) => !!p && (hasIcon(p.icon) || !!p.emoji);

/** A picture on a soft glowing disc, so every card has the same weight. */
function Medallion({ e, size = 64, tone = 0 }: { e?: PicT; size?: number; tone?: number }) {
  if (!hasPic(e)) return null;
  const bg = ["radial-gradient(circle at 35% 30%, #ffffff 0%, #ece9ff 55%, #dcd6ff 100%)", "radial-gradient(circle at 35% 30%, #ffffff 0%, #ffeede 55%, #ffdcc2 100%)",
    "radial-gradient(circle at 35% 30%, #ffffff 0%, #e2f6ec 55%, #c9edd9 100%)", "radial-gradient(circle at 35% 30%, #ffffff 0%, #e3efff 55%, #cfe2ff 100%)"][tone % 4];
  return (
    <span className="relative inline-flex items-center justify-center rounded-full shrink-0"
      style={{ width: size, height: size, background: bg, boxShadow: "0 1px 0 #fff inset, 0 10px 20px -12px rgba(52,44,140,0.55)" }}>
      <Pic p={e} size={size * 0.68} />
    </span>
  );
}

/** The four tile colourways (violet, peach, mint, sky): backdrop, rings, accent. */
const TONES = [
  { bg: "linear-gradient(155deg,#f4f1ff 0%,#e3ddff 55%,#cfc6ff 100%)", ring: "rgba(125,111,234,0.22)", accent: "#7d6fea", deep: "#4b3fc4" },
  { bg: "linear-gradient(155deg,#fff6ee 0%,#ffe4cf 55%,#ffcfae 100%)", ring: "rgba(240,138,93,0.24)", accent: "#f08a5d", deep: "#c2552c" },
  { bg: "linear-gradient(155deg,#effbf5 0%,#d5f3e3 55%,#b5e9cf 100%)", ring: "rgba(52,168,110,0.22)", accent: "#34a86e", deep: "#1d7a4c" },
  { bg: "linear-gradient(155deg,#eef6ff 0%,#d6e8ff 55%,#bad7ff 100%)", ring: "rgba(76,130,230,0.22)", accent: "#4c82e6", deep: "#2c5bb8" },
];
const toneOf = (t: number) => TONES[((t % 4) + 4) % 4];

/** A picture as a small illustrated scene: a tinted panel with soft rings and
 *  sparkles behind it and a shadow on the ground under it, gently bobbing. */
function Art({ e, tone = 0, height = 150, size, live = true, className = "" }: { e?: PicT; tone?: number; height?: number; size?: number; live?: boolean; className?: string }) {
  if (!hasPic(e)) return null;
  const t = toneOf(tone), icon = size ?? Math.round(height * 0.62);
  return (
    <div className={`relative w-full overflow-hidden rounded-[22px] flex items-center justify-center ${className}`}
      style={{ height, background: t.bg, boxShadow: "0 1px 0 rgba(255,255,255,0.9) inset, 0 -1px 0 rgba(52,44,140,0.06) inset" }}>
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice">
        <circle cx="100" cy="58" r="34" fill="none" stroke={t.ring} strokeWidth="1.5" />
        <circle cx="100" cy="58" r="50" fill="none" stroke={t.ring} strokeWidth="1.2" strokeDasharray="2 5" />
        <circle cx="100" cy="58" r="68" fill="none" stroke={t.ring} strokeWidth="1" opacity="0.6" />
        <path d="M30 22l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#fff" opacity="0.95" />
        <path d="M168 30l1.2 3.3 3.3 1.2-3.3 1.2-1.2 3.3-1.2-3.3-3.3-1.2 3.3-1.2z" fill={t.accent} opacity="0.55" />
        <circle cx="160" cy="92" r="2.4" fill="#fff" opacity="0.9" />
        <circle cx="42" cy="88" r="1.8" fill={t.accent} opacity="0.5" />
      </svg>
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ width: icon * 1.3, height: icon * 1.3, background: "radial-gradient(circle at 38% 32%, rgba(255,255,255,0.95), rgba(255,255,255,0.45) 70%, rgba(255,255,255,0) 72%)" }} />
      <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
        style={{ bottom: height * 0.1, width: icon * 0.78, height: icon * 0.14, background: t.deep, opacity: 0.16, filter: "blur(3px)" }} />
      <motion.div className="relative" style={{ marginBottom: height * 0.06 }}
        animate={live ? { y: [0, -5, 0] } : { y: 0 }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
        <Pic p={e} size={icon} />
      </motion.div>
    </div>
  );
}

/** A numbered badge in the item's colour. */
function Badge({ n, tone, className = "" }: { n: number; tone: number; className?: string }) {
  const t = toneOf(tone);
  return (
    <span className={`inline-flex items-center justify-center rounded-full text-[13px] font-black text-white tabular-nums w-7 h-7 ${className}`}
      style={{ background: `linear-gradient(135deg, ${t.accent}, ${t.deep})`, boxShadow: `0 6px 12px -6px ${t.deep}` }}>{n}</span>
  );
}

// ── Focus: reveal, spotlight and the marker loop ─────────────────────────────

/** A hand-drawn loop, drawn around whatever it sits in (the parent must be relative). */
function MarkerLoop({ inset = -10, color = MARKER }: { inset?: number; color?: string }) {
  return (
    <svg aria-hidden="true" className="absolute pointer-events-none overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none"
      style={{ inset, width: `calc(100% - ${2 * inset}px)`, height: `calc(100% - ${2 * inset}px)` }}>
      <motion.path d="M10 55 C 6 22, 36 6, 66 8 C 92 10, 99 38, 95 62 C 91 88, 56 97, 28 92 C 8 88, 2 66, 9 44 C 12 34, 18 27, 25 22"
        fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0, opacity: 0.9 }} animate={{ pathLength: 1, opacity: 0.9 }} transition={{ duration: 0.65, ease: "easeInOut" }} />
    </svg>
  );
}

/** Reveals an item and puts it in or out of focus. */
function Focus({ show, active, dimmed, delay = 0, className = "", style, children, marker = true }: {
  show: boolean; active: boolean; dimmed: boolean; delay?: number; className?: string; style?: CSSProperties; children: ReactNode; marker?: boolean;
}) {
  // Whatever comes into focus (or appears last) is scrolled into view on a small screen.
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef({ show, active });
  useEffect(() => {
    const appeared = show && !was.current.show, focused = active && !was.current.active;
    was.current = { show, active };
    if (appeared || focused) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [show, active]);
  return (
    <motion.div ref={ref} className={`relative ${className}`} style={style}
      initial={false}
      animate={!show ? { opacity: 1, y: 0, scale: 0.97, filter: "blur(0px) saturate(1)" }
        : { opacity: dimmed ? 0.45 : 1, y: active ? -4 : 0, scale: active ? 1.035 : 1, filter: dimmed ? "blur(0px) saturate(0.55)" : "blur(0px) saturate(1)" }}
      transition={{ duration: 0.5, ease, delay: show ? delay : 0 }}>
      {children}
      {/* Not said yet: a calm "coming up" slot in its place, so the layout is already there. */}
      <motion.div aria-hidden="true" className="absolute inset-0 rounded-[inherit] flex items-center justify-center pointer-events-none"
        style={{ background: "repeating-linear-gradient(135deg, rgba(255,255,255,0.62) 0 10px, rgba(243,240,255,0.5) 10px 20px)", border: "2px dashed rgba(125,111,234,0.35)",
          backdropFilter: "blur(10px) saturate(1.3)", WebkitBackdropFilter: "blur(10px) saturate(1.3)" }}
        initial={false} animate={{ opacity: show ? 0 : 1 }} transition={{ duration: 0.35, delay: show ? delay : 0 }}>
        <span className="w-10 h-10 rounded-full flex items-center justify-center font-display text-lg font-black"
          style={{ background: "rgba(255,255,255,0.85)", color: "rgba(125,111,234,0.6)", boxShadow: "0 6px 14px -8px rgba(52,44,140,0.5)" }}>?</span>
      </motion.div>
      <AnimatePresence>{show && active && marker && <MarkerLoop key="m" />}</AnimatePresence>
    </motion.div>
  );
}

const focusOf = (i: number, hl: number | null) => ({ active: hl === i, dimmed: hl != null && hl !== i });

// ── Numbers that count up ────────────────────────────────────────────────────

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/** Counts a number up from 0 when it appears (keeps any prefix/suffix like ₹ or cm). */
function CountUp({ text, start = true, duration = 0.9 }: { text: string; start?: boolean; duration?: number }) {
  const m = text.match(/^(.*?)(-?\d[\d,]*(?:\.\d+)?)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, "")) : NaN;
  const decimals = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const v = useMotionValue(0);
  const shown = useTransform(v, (x) => (m ? `${m[1]}${x.toFixed(decimals)}${m[3]}` : text));
  useEffect(() => {
    if (!m || !start) return;
    v.set(0);
    const c = animate(v, target, { duration, ease: "easeOut" });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, start]);
  if (!m || !Number.isFinite(target)) return <>{text}</>;
  return <motion.span className="tabular-nums">{shown}</motion.span>;
}

/** "24 × 15 = 360": the working first, then the result counts up. */
function Working({ text, show }: { text: string; show: boolean }) {
  const at = text.lastIndexOf("=");
  if (at < 0) return <>{text}</>;
  return (
    <span className="inline-flex items-baseline gap-1">
      <span>{text.slice(0, at).trim()}</span>
      <span style={{ color: VIOLET }}>=</span>
      <span className="font-black" style={{ color: "#2b2f8f" }}><CountUp text={text.slice(at + 1).trim()} start={show} /></span>
    </span>
  );
}

/** Text that appears a few words at a time. */
function Words({ text, className = "", style, delay = 0 }: { text: string; className?: string; style?: CSSProperties; delay?: number }) {
  const words = text.split(" ");
  return (
    <span className={className} style={style}>
      {words.map((w, i) => (
        <motion.span key={i} className="inline-block whitespace-pre" initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: delay + i * 0.035, duration: 0.3 }}>
          {w}{i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </span>
  );
}

// ── Shared surfaces ──────────────────────────────────────────────────────────

// Frosted glass: on a painted landscape the scenery glows through softly.
const card: CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(248,247,255,0.84) 100%)",
  backdropFilter: "blur(14px) saturate(1.4)", WebkitBackdropFilter: "blur(14px) saturate(1.4)",
  borderColor: "rgba(255,255,255,0.9)",
  boxShadow: "0 1px 0 #fff inset, 0 0 0 1px rgba(110,100,210,0.1), 0 24px 44px -24px rgba(40,30,120,0.55)",
};
const glassPanel: CSSProperties = { ...card, borderRadius: 28, border: "1px solid rgba(255,255,255,0.9)" };
const focusCard: CSSProperties = {
  borderColor: "rgba(125,111,234,0.7)",
  boxShadow: "0 0 0 4px rgba(125,111,234,0.14), 0 22px 40px -22px rgba(91,110,232,0.9)",
};

// ── Kinds ────────────────────────────────────────────────────────────────────

function Sparkles() {
  const bits = [[-78, -40, 0], [84, -54, 0.15], [-96, 34, 0.3], [92, 30, 0.45], [-30, -82, 0.6], [40, 76, 0.75]];
  return (
    <>
      {bits.map(([x, y, d], i) => (
        <motion.svg key={i} viewBox="0 0 20 20" width={i % 2 ? 14 : 20} height={i % 2 ? 14 : 20} className="absolute left-1/2 top-1/2" aria-hidden="true"
          initial={{ opacity: 0, x: 0, y: 0, scale: 0 }} animate={{ opacity: [0, 1, 0.8, 1], x, y, scale: [0, 1.2, 0.9, 1], rotate: [0, 45, 90] }}
          transition={{ delay: 0.25 + d, duration: 1.1, ease }}>
          <path d="M10 0l2.4 7.6L20 10l-7.6 2.4L10 20l-2.4-7.6L0 10l7.6-2.4z" fill={i % 3 === 0 ? "#ffcf5c" : i % 3 === 1 ? "#a79cf5" : "#8fd3b0"} />
        </motion.svg>
      ))}
    </>
  );
}

function Title({ v }: { v: Extract<BoardVisual, { kind: "title" }> }) {
  const big = useBig();
  return (
    <div className="flex flex-col items-center text-center gap-4 px-4">
      {hasPic(v) && (
        <motion.div className="relative" initial={{ scale: 0.5, opacity: 0, y: 24 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ duration: 0.75, ease }}>
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ width: big ? 340 : 230, height: big ? 340 : 230, background: "radial-gradient(closest-side, rgba(167,156,245,0.5), rgba(167,156,245,0))" }} />
          {/* A sunny disc with slowly turning rings, like a stage for the picture. */}
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ width: big ? 230 : 160, height: big ? 230 : 160, background: "radial-gradient(circle at 35% 30%, #ffffff 0%, #f1eeff 60%, #e2dcff 100%)",
              boxShadow: "0 1px 0 #fff inset, 0 30px 50px -28px rgba(75,63,196,0.65)" }} />
          <motion.svg aria-hidden="true" viewBox="0 0 100 100" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ width: big ? 270 : 190, height: big ? 270 : 190 }} animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }}>
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(125,111,234,0.35)" strokeWidth="0.6" strokeDasharray="1.5 4" />
            <circle cx="50" cy="4" r="2.2" fill="#ffcf5c" /><circle cx="96" cy="50" r="1.6" fill="#8fd3b0" /><circle cx="12" cy="76" r="1.8" fill="#f5a3c7" />
          </motion.svg>
          <Sparkles />
          <motion.div animate={{ y: [0, -9, 0], rotate: [0, -2, 0, 2, 0] }} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}>
            <Pic p={v} size={big ? 180 : 128} />
          </motion.div>
        </motion.div>
      )}
      <motion.h2 className={`font-display font-extrabold tracking-tight ${big ? "text-4xl sm:text-6xl" : "text-3xl sm:text-5xl"}`}
        style={{ background: "linear-gradient(120deg, #1F2440 10%, rgb(var(--brand-ink)) 60%, rgb(var(--brand)) 90%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
          filter: "drop-shadow(0 2px 0 rgba(255,255,255,0.9)) drop-shadow(0 0 18px rgba(255,255,255,0.85))" }}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.55, ease }}>
        {v.title}
      </motion.h2>
      {v.subtitle && <Words text={v.subtitle} delay={0.4} className={`inline-block font-bold rounded-full px-5 py-1.5 ${big ? "max-w-2xl text-lg sm:text-2xl" : "max-w-xl text-base sm:text-xl"}`}
        style={{ color: "rgba(31,36,64,0.75)", background: "rgba(255,255,255,0.6)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }} />}
    </div>
  );
}

function Cards({ v, step, hl }: { v: Extract<BoardVisual, { kind: "cards" }>; step: number; hl: number | null }) {
  const big = useBig();
  const cols = v.items.length <= 2 ? "sm:grid-cols-2" : v.items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4";
  return (
    <div className={`grid grid-cols-1 ${cols} gap-4 sm:gap-5 w-full ${big ? "max-w-[1180px] mx-auto" : ""}`}>
      {v.items.map((it, i) => {
        const f = focusOf(i, hl);
        return (
          <Focus key={i} show={i < step} {...f} className={`rounded-[28px] border flex flex-col gap-3 p-2.5 transition-[box-shadow,border-color] duration-300 ${big ? "items-center text-center" : "items-start"}`}
            style={{ ...card, ...(f.active ? focusCard : {}) }}>
            {hasPic(it)
              ? <Art e={it} tone={i} height={big ? (v.items.length > 3 ? 150 : 190) : 120} live={i < step} />
              : <div className="h-2" />}
            <Badge n={i + 1} tone={i} className="absolute top-4 left-4" />
            <div className={`flex flex-col gap-1.5 px-3 pb-3 ${big ? "items-center" : ""}`}>
              <p className={`font-display font-extrabold leading-tight ${big ? "text-xl sm:text-[26px]" : "text-lg"}`} style={{ color: INK }}>{it.title}</p>
              {it.text && <p className={`font-semibold leading-snug ${big ? "text-base sm:text-lg" : "text-sm"}`} style={{ color: SOFT }}>{it.text}</p>}
            </div>
          </Focus>
        );
      })}
    </div>
  );
}

function Flow({ v, step, hl }: { v: Extract<BoardVisual, { kind: "flow" }>; step: number; hl: number | null }) {
  const big = useBig();
  return (
    <div className="flex flex-wrap items-stretch justify-center gap-y-4 w-full">
      {v.items.map((it, i) => {
        const f = focusOf(i, hl);
        return (
          <div key={i} className="flex items-center">
            {i > 0 && (
              <div className="relative w-9 sm:w-12 mx-1 flex items-center" aria-hidden="true">
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(125,111,234,0.14)" }}>
                  <motion.div className={i < step ? "ml-flow-x h-full" : "h-full"} initial={false}
                    animate={{ width: i < step ? "100%" : "0%" }} transition={{ duration: 0.5, ease }} />
                </div>
                <motion.svg viewBox="0 0 12 14" width="12" height="14" className="absolute -right-1.5" initial={false}
                  animate={{ opacity: i < step ? 1 : 0.25 }}><path d="M1 1l9 6-9 6z" fill={i < step ? "#5B6EE8" : "#c9c3f3"} /></motion.svg>
              </div>
            )}
            <Focus show={i < step} {...f} className={`${big ? (v.items.length > 4 ? "w-[160px] sm:w-[180px]" : v.items.length > 3 ? "w-[170px] sm:w-[215px]" : "w-[200px] sm:w-[260px]") : "w-[150px] sm:w-[178px]"} rounded-[28px] border p-2.5 flex flex-col items-center text-center gap-2 transition-[box-shadow,border-color] duration-300`}
              style={{ ...card, ...(f.active ? focusCard : {}) }}>
              {hasPic(it) && <Art e={it} tone={i} height={big ? (v.items.length > 3 ? 120 : 150) : 96} live={i < step} />}
              <Badge n={i + 1} tone={i} className="absolute top-4 left-4" />
              <div className="flex flex-col gap-1 px-2 pb-2.5">
                <p className={`font-display font-extrabold leading-tight ${big ? "text-lg sm:text-[22px]" : ""}`} style={{ color: INK }}>{it.label}</p>
                {it.text && <p className={`font-semibold leading-snug ${big ? "text-sm sm:text-base" : "text-xs"}`} style={{ color: SOFT }}>{it.text}</p>}
              </div>
            </Focus>
          </div>
        );
      })}
    </div>
  );
}

function Steps({ v, step, hl }: { v: Extract<BoardVisual, { kind: "steps" }>; step: number; hl: number | null }) {
  const answerShown = !!v.answer && step > v.steps.length;
  return (
    <div className="w-full max-w-3xl mx-auto grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-start">
      <motion.div className="rounded-[26px] border p-5 lg:sticky lg:top-0" style={{ ...card, background: "linear-gradient(160deg,#ffffff 0%,#f3f0ff 100%)" }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}>
        <div className="flex items-center gap-3 mb-3">
          <Medallion e={v} size={52} />
          <p className="text-cap font-black uppercase tracking-[0.18em]" style={{ color: VIOLET }}>The problem</p>
        </div>
        <Words text={v.problem} className="block font-bold text-base sm:text-lg leading-snug" style={{ color: INK }} />
      </motion.div>
      <div className="flex flex-col gap-2.5">
        {v.steps.map((s, i) => {
          const f = focusOf(i, hl);
          return (
            <Focus key={i} show={i < step} {...f} className="rounded-2xl border px-4 py-3 flex items-center gap-3 transition-[box-shadow,border-color] duration-300"
              style={{ ...card, ...(f.active ? focusCard : {}) }}>
              <span className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-black text-white"
                style={{ background: i < step - 1 && !f.active ? "linear-gradient(135deg,#86e0b0,#22a565)" : "rgb(var(--brand))", color: "rgb(var(--brand-on))", boxShadow: "0 3px 0 rgb(var(--brand-lip))" }}>
                {i < step - 1 && !f.active ? "✓" : i + 1}
              </span>
              <p className="flex-1 font-semibold leading-snug" style={{ color: INK }}>{s.text}</p>
              {s.work && (
                <span className="shrink-0 rounded-xl px-3 py-1.5 font-extrabold tabular-nums text-copy" style={{ background: "linear-gradient(180deg,#f3f2ff,#e8e5ff)", color: "#3f3fa6", boxShadow: "0 1px 0 #fff inset" }}>
                  <Working text={s.work} show={i < step} />
                </span>
              )}
            </Focus>
          );
        })}
        {v.answer && (
          <Focus show={answerShown} active={false} dimmed={false} marker={false} className="rounded-2xl border px-4 py-3.5 flex items-center gap-3"
            style={{ background: "linear-gradient(180deg,#ecfdf3,#d1fae1)", borderColor: "#4ade80", boxShadow: "0 0 0 4px rgba(74,222,128,0.18), 0 16px 28px -16px rgba(22,163,74,0.6)" }}>
            <BoardIcon name="check" size={32} />
            <p className="font-extrabold text-lg" style={{ color: "#14532d" }}>{v.answer}</p>
            {answerShown && <MarkerLoop inset={-8} color="#22c55e" />}
          </Focus>
        )}
      </div>
    </div>
  );
}

function Side({ s, show, f, tone }: { s: CompareSide; show: boolean; f: { active: boolean; dimmed: boolean }; tone: number }) {
  const big = useBig();
  return (
    <Focus show={show} {...f} className="flex-1 rounded-[28px] border flex flex-col gap-4 p-2.5 transition-[box-shadow,border-color] duration-300" style={{ ...card, ...(f.active ? focusCard : {}) }}>
      {hasPic(s) && <Art e={s} tone={tone} height={big ? 160 : 112} live={show} />}
      <div className={`flex flex-col gap-3.5 ${big ? "px-5 pb-5" : "px-4 pb-4"} ${hasPic(s) ? "" : "pt-4"}`}>
        <p className={`font-display font-extrabold leading-tight ${big ? "text-2xl sm:text-[32px]" : "text-2xl"}`} style={{ color: INK }}>{s.title}</p>
        <ul className="space-y-2.5">
          {s.points.map((p, i) => (
            <motion.li key={i} className={`flex items-start gap-3 font-semibold leading-snug ${big ? "text-base sm:text-xl" : "text-[15px]"}`} style={{ color: INK }}
              initial={false} animate={{ opacity: show ? 1 : 0, x: show ? 0 : -8 }} transition={{ delay: show ? 0.25 + i * 0.12 : 0 }}>
              <span className={`shrink-0 rounded-full flex items-center justify-center ${big ? "w-7 h-7 mt-0.5" : "w-6 h-6"}`} style={{ background: toneOf(tone).bg, boxShadow: `0 0 0 1.5px ${toneOf(tone).ring}` }}>
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke={toneOf(tone).deep} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="pt-0.5">{p}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </Focus>
  );
}

function Compare({ v, step, hl }: { v: Extract<BoardVisual, { kind: "compare" }>; step: number; hl: number | null }) {
  const big = useBig();
  return (
    <div className={`w-full flex flex-col sm:flex-row items-stretch gap-4 ${big ? "max-w-[1100px] mx-auto" : ""}`}>
      <Side s={v.left} show={step >= 1} f={focusOf(0, hl)} tone={0} />
      <motion.div className={`self-center shrink-0 rounded-full flex items-center justify-center font-display font-black text-white ${big ? "w-16 h-16 text-lg" : "w-12 h-12 text-sm"}`}
        style={{ background: "linear-gradient(135deg,#a79cf5,#5B6EE8 60%,#f08a5d)", boxShadow: "0 0 0 6px rgba(255,255,255,0.9), 0 0 0 7px rgba(125,111,234,0.18), 0 16px 28px -12px rgba(91,110,232,0.9)" }}
        initial={false} animate={{ scale: step >= 2 ? 1 : 0.6, opacity: step >= 2 ? 1 : 0.3 }}>VS</motion.div>
      <Side s={v.right} show={step >= 2} f={focusOf(1, hl)} tone={1} />
    </div>
  );
}

function Scatter({ v, step, hl }: { v: Extract<BoardVisual, { kind: "scatter" }>; step: number; hl: number | null }) {
  const uid = useId().replace(/:/g, "");
  const W = 560, H = 360, L = 62, R = 24, T = 26, B = 54;
  const xmax = v.x.max || 10, ymax = v.y.max || 10;
  const sx = (x: number) => L + (Math.max(0, Math.min(xmax, x)) / xmax) * (W - L - R);
  const sy = (y: number) => H - B - (Math.max(0, Math.min(ymax, y)) / ymax) * (H - T - B);
  const showPts = step >= 1, showFit = !!v.fit && step >= 2, showPred = !!v.predict && step >= (v.fit ? 3 : 2);
  const sorting = !!v.groups?.length;
  const fitPath = (() => {
    if (!v.fit) return "";
    if (v.fit.type === "threshold") return `M${sx(v.fit.at)} ${sy(0)} V${sy(ymax)}`;
    const { m, c } = v.fit;
    return `M${sx(0)} ${sy(c)} L${sx(xmax)} ${sy(m * xmax + c)}`;
  })();
  // Shade the two sides of a boundary in their group colours once it is drawn.
  const sidePaths = (() => {
    if (!sorting || !v.fit) return null;
    if (v.fit.type === "threshold") {
      const x = sx(v.fit.at);
      return [`M${L} ${T}H${x}V${H - B}H${L}Z`, `M${x} ${T}H${W - R}V${H - B}H${x}Z`];
    }
    const { m, c } = v.fit, y0 = sy(c), y1 = sy(m * xmax + c);
    return [`M${L} ${T}H${W - R}V${y1}L${L} ${y0}Z`, `M${L} ${y0}L${W - R} ${y1}V${H - B}H${L}Z`];
  })();
  // Which group lives on the first side (above the line / left of the cut-off).
  const above = (() => {
    const fit = v.fit;
    const g0 = v.points.filter((pt) => pt.g === 0);
    if (!sorting || !fit || !g0.length) return 0;
    const onFirst = g0.filter((pt) => (fit.type === "line" ? pt.y > fit.m * pt.x + fit.c : pt.x <= fit.at)).length;
    return onFirst >= g0.length / 2 ? 0 : 1;
  })();
  const p = v.predict;
  const py = p ? (p.y ?? (v.fit?.type === "line" ? v.fit.m * p.x + v.fit.c : ymax / 2)) : 0;
  const pColor = p?.g != null ? GROUP[p.g] : "#f2b13a";
  const ticks = (max: number) => Array.from({ length: 6 }, (_, i) => (max / 5) * i);
  const big = useBig();
  return (
    <div className={`w-full mx-auto ${big ? "max-w-[900px] px-5 pt-4 pb-2" : "max-w-[680px]"}`} style={big ? glassPanel : undefined}>
      {sorting && (
        <div className="flex flex-wrap justify-center gap-2 mb-2">
          {v.groups!.map((g, i) => (
            <span key={i} className={`inline-flex items-center gap-1.5 rounded-full border font-extrabold ${big ? "px-4 py-1.5 text-base" : "px-3 py-1 text-sm"}`}
              style={{ background: GROUP_SOFT[i], borderColor: `${GROUP[i]}55`, color: INK }}>
              <span className="w-3 h-3 rounded-full" style={{ background: GROUP[i] }} />
              {hasPic(g) && <Pic p={g} size={big ? 28 : 20} />}{g.name}
            </span>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`${v.y.label} against ${v.x.label}`}
        style={big ? { maxHeight: "calc(100dvh - 360px)", minHeight: 240 } : undefined}>
        <defs>
          <clipPath id={`plot${uid}`}><rect x={L} y={T} width={W - L - R} height={H - T - B} rx="12" /></clipPath>
          <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fdfcff" /><stop offset="1" stopColor="#f1eeff" /></linearGradient>
          <radialGradient id={`pt${uid}`} cx="35%" cy="30%"><stop offset="0" stopColor="#fff" stopOpacity="0.85" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></radialGradient>
        </defs>
        <rect x={L} y={T} width={W - L - R} height={H - T - B} rx="12" fill={`url(#bg${uid})`} stroke="rgba(110,100,210,0.18)" />
        <g clipPath={`url(#plot${uid})`}>
          {sidePaths && sidePaths.map((d, i) => (
            <motion.path key={i} d={d} fill={GROUP[i === 0 ? above : 1 - above]} initial={false} animate={{ opacity: showFit ? 0.08 : 0 }} transition={{ duration: 0.8 }} />
          ))}
        </g>
        {ticks(xmax).map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={T} y2={H - B} stroke="rgba(110,100,210,0.1)" />
            <text x={sx(t)} y={H - B + 18} textAnchor="middle" fontSize="12" fontWeight="700" fill={SOFT}>{fmt(t)}</text>
          </g>
        ))}
        {ticks(ymax).map((t) => (
          <g key={`y${t}`}>
            <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke="rgba(110,100,210,0.1)" />
            <text x={L - 10} y={sy(t) + 4} textAnchor="end" fontSize="12" fontWeight="700" fill={SOFT}>{fmt(t)}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 10} textAnchor="middle" fontSize="14" fontWeight="800" fill={INK}>{v.x.label}{v.x.unit ? ` (${v.x.unit})` : ""}</text>
        <text transform={`translate(16 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="14" fontWeight="800" fill={INK}>{v.y.label}{v.y.unit ? ` (${v.y.unit})` : ""}</text>

        <g clipPath={`url(#plot${uid})`}>
          {v.fit && (
            <motion.path d={fitPath} fill="none" stroke={sorting ? INK : BLUE} strokeWidth="4" strokeLinecap="round" strokeDasharray={sorting ? "12 9" : undefined}
              initial={false} animate={{ pathLength: showFit ? 1 : 0, opacity: showFit ? 1 : 0 }} transition={{ duration: 1, ease }}
              style={{ filter: "drop-shadow(0 4px 6px rgba(52,44,140,0.25))" }} />
          )}
        </g>

        {v.points.map((pt, i) => {
          const active = hl === i, dim = hl != null && !active;
          const fill = pt.g != null ? GROUP[pt.g] : BLUE;
          // A sorted point wears its group's picture (a green or a ripe mango) on a little badge.
          const icon = pt.g != null ? v.groups?.[pt.g]?.icon : undefined;
          return (
            <motion.g key={i} initial={false} animate={{ opacity: showPts ? (dim ? 0.35 : 1) : 0 }} transition={{ duration: 0.4, delay: showPts && !dim ? i * 0.06 : 0 }}>
              {hasIcon(icon) ? (
                <motion.g initial={false} animate={{ scale: showPts ? (active ? 1.3 : 1) : 0 }} transition={{ duration: 0.45, ease, delay: showPts ? i * 0.06 : 0 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                  <circle cx={sx(pt.x)} cy={sy(pt.y)} r="14" fill="#fff" stroke={fill} strokeWidth="3" style={{ filter: "drop-shadow(0 4px 5px rgba(52,44,140,0.28))" }} />
                  <g transform={`translate(${sx(pt.x) - 10} ${sy(pt.y) - 10.5})`}><BoardIcon name={icon} size={20} style={{ filter: "none" }} /></g>
                </motion.g>
              ) : (
                <>
                  <motion.circle cx={sx(pt.x)} cy={sy(pt.y)} fill={fill} stroke="#fff" strokeWidth="3" initial={false}
                    animate={{ r: showPts ? (active ? 13 : 9) : 0 }} transition={{ duration: 0.4, ease }} style={{ filter: "drop-shadow(0 3px 4px rgba(52,44,140,0.3))" }} />
                  <circle cx={sx(pt.x) - 2.5} cy={sy(pt.y) - 2.5} r={showPts ? 4 : 0} fill={`url(#pt${uid})`} />
                </>
              )}
              {active && showPts && (
                <motion.path d={`M${sx(pt.x) - 22} ${sy(pt.y) + 2} C ${sx(pt.x) - 22} ${sy(pt.y) - 22}, ${sx(pt.x) + 22} ${sy(pt.y) - 24}, ${sx(pt.x) + 22} ${sy(pt.y)} C ${sx(pt.x) + 22} ${sy(pt.y) + 22}, ${sx(pt.x) - 18} ${sy(pt.y) + 24}, ${sx(pt.x) - 20} ${sy(pt.y) - 6}`}
                  fill="none" stroke={MARKER} strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
              )}
            </motion.g>
          );
        })}

        {p && (
          <motion.g initial={false} animate={{ opacity: showPred ? 1 : 0 }} transition={{ duration: 0.4 }}>
            <line x1={sx(p.x)} x2={sx(p.x)} y1={sy(py)} y2={H - B} stroke={pColor} strokeWidth="2" strokeDasharray="5 5" />
            {!sorting && <line x1={L} x2={sx(p.x)} y1={sy(py)} y2={sy(py)} stroke={pColor} strokeWidth="2" strokeDasharray="5 5" />}
            <motion.circle cx={sx(p.x)} cy={sy(py)} r="20" fill="none" stroke={pColor} strokeWidth="3"
              animate={showPred ? { r: [12, 28], opacity: [0.7, 0] } : {}} transition={{ duration: 1.4, repeat: Infinity }} />
            <path d={`M${sx(p.x)} ${sy(py) - 13} l3.6 8.4 9 .8-6.8 6 2 8.8-7.8-4.6-7.8 4.6 2-8.8-6.8-6 9-.8z`} fill={pColor} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
            {p.label && (
              <g transform={`translate(${Math.min(sx(p.x) + 18, W - R - 158)} ${Math.max(sy(py) - 48, T + 4)})`}>
                <rect width="158" height="32" rx="16" fill="#fff" stroke={pColor} strokeWidth="2" style={{ filter: "drop-shadow(0 6px 8px rgba(52,44,140,0.18))" }} />
                <text x="79" y="21" textAnchor="middle" fontSize="13.5" fontWeight="800" fill={INK}>{p.label}</text>
              </g>
            )}
          </motion.g>
        )}
      </svg>
    </div>
  );
}

function Bars({ v, step, hl }: { v: Extract<BoardVisual, { kind: "bars" }>; step: number; hl: number | null }) {
  const uid = useId().replace(/:/g, "");
  const W = 560, H = 330, L = 50, R = 18, T = 34, B = 52;
  const max = Math.max(1, ...v.values) * 1.18;
  const bw = (W - L - R) / v.cats.length;
  const sy = (y: number) => H - B - (y / max) * (H - T - B);
  return (
    <div className="w-full max-w-[640px] mx-auto">
      {v.title && <p className="text-center font-display text-lg font-extrabold mb-1" style={{ color: INK }}>{v.title}</p>}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={v.title ?? "Bar chart"}>
        <defs>
          <linearGradient id={`bar${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b4aaf8" /><stop offset="1" stopColor="#5B6EE8" /></linearGradient>
          <linearGradient id={`barhl${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd08a" /><stop offset="1" stopColor="#f08a5d" /></linearGradient>
          <linearGradient id={`gloss${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={L} x2={W - R} y1={sy(max * f / 1.18)} y2={sy(max * f / 1.18)} stroke="rgba(110,100,210,0.1)" strokeDasharray="4 6" />)}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#b7b2ea" strokeWidth="3" strokeLinecap="round" />
        {v.cats.map((c, i) => {
          const shown = i < step, h = shown ? H - B - sy(v.values[i]) : 0, x = L + i * bw + bw * 0.18, w = bw * 0.64;
          const active = hl === i, dim = hl != null && !active && shown;
          return (
            <motion.g key={i} initial={false} animate={{ opacity: dim ? 0.38 : 1 }}>
              <motion.rect x={x} width={w} rx="12" fill={active ? `url(#barhl${uid})` : `url(#bar${uid})`}
                initial={false} animate={{ y: H - B - h, height: h }} transition={{ duration: 0.8, ease }}
                style={{ filter: "drop-shadow(0 8px 8px rgba(52,44,140,0.2))" }} />
              <motion.rect x={x} width={w * 0.5} rx="12" fill={`url(#gloss${uid})`} initial={false} animate={{ y: H - B - h, height: h }} transition={{ duration: 0.8, ease }} />
              <motion.g initial={false} animate={{ y: H - B - h - 10, opacity: shown ? 1 : 0 }} transition={{ duration: 0.8, ease }}>
                <text x={x + w / 2} textAnchor="middle" fontSize="16" fontWeight="800" fill={INK}>
                  {shown ? <CountUpSvg value={v.values[i]} suffix={v.unit ? ` ${v.unit}` : ""} /> : null}
                </text>
              </motion.g>
              {active && shown && (
                <motion.ellipse cx={x + w / 2} cy={H - B - h - 15} rx={w * 0.62} ry="17" fill="none" stroke={MARKER} strokeWidth="3"
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
              )}
              <text x={x + w / 2} y={H - B + 22} textAnchor="middle" fontSize="13" fontWeight="700" fill={dim ? "rgba(31,36,64,0.35)" : SOFT}>{c}</text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

/** Counting number inside an SVG <text>. */
function CountUpSvg({ value, suffix = "" }: { value: number; suffix?: string }) {
  const v = useMotionValue(0);
  const t = useTransform(v, (x) => `${Number.isInteger(value) ? Math.round(x) : x.toFixed(1)}${suffix}`);
  useEffect(() => { const c = animate(v, value, { duration: 0.8, ease: "easeOut" }); return () => c.stop(); }, [value, v]);
  return <motion.tspan>{t}</motion.tspan>;
}

function NumberLine({ v, step, hl }: { v: Extract<BoardVisual, { kind: "numberline" }>; step: number; hl: number | null }) {
  const W = 600, H = 200, L = 34, R = 34, Y = 130;
  const span = v.max - v.min || 1;
  const sx = (x: number) => L + ((x - v.min) / span) * (W - L - R);
  const n = Math.min(40, Math.round(span / (v.step || 1)));
  const ticks = Array.from({ length: n + 1 }, (_, i) => v.min + i * (span / n));
  const every = Math.ceil((n + 1) / 12);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[720px] h-auto mx-auto" role="img" aria-label="Number line">
      <line x1={L - 12} x2={W - R + 12} y1={Y} y2={Y} stroke="#a9a3e6" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${W - R + 6} ${Y - 7}l10 7-10 7`} fill="none" stroke="#a9a3e6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={sx(t)} x2={sx(t)} y1={Y - 10} y2={Y + 10} stroke={i % every === 0 ? "#3b3f8f" : "#c3bfee"} strokeWidth="2.5" strokeLinecap="round" />
          {i % every === 0 && <text x={sx(t)} y={Y + 32} textAnchor="middle" fontSize="13" fontWeight="700" fill={SOFT}>{fmt(t)}</text>}
        </g>
      ))}
      {(v.hops ?? []).map(([a, b], i) => {
        const shown = v.marks.length + i < step, x1 = sx(a), x2 = sx(b), mid = (x1 + x2) / 2, lift = Math.min(78, Math.abs(x2 - x1) * 0.45 + 20);
        return (
          <g key={`h${i}`}>
            <motion.path d={`M${x1} ${Y - 7} Q${mid} ${Y - 7 - lift * 2} ${x2} ${Y - 7}`} fill="none" stroke="#f08a5d" strokeWidth="4" strokeLinecap="round"
              initial={false} animate={{ pathLength: shown ? 1 : 0, opacity: shown ? 1 : 0 }} transition={{ duration: 0.75, ease }} />
            <motion.text x={mid} y={Y - lift - 14} textAnchor="middle" fontSize="13" fontWeight="800" fill="#c2552c" initial={false} animate={{ opacity: shown ? 1 : 0 }}>
              {b - a > 0 ? `+${fmt(b - a)}` : fmt(b - a)}
            </motion.text>
          </g>
        );
      })}
      {v.marks.map((m, i) => {
        const shown = i < step, active = hl === i, dim = hl != null && !active;
        return (
          <motion.g key={i} initial={false} animate={{ opacity: shown ? (dim ? 0.4 : 1) : 0, y: shown ? 0 : -18 }} transition={{ duration: 0.45, ease }}>
            <circle cx={sx(m.value)} cy={Y} r={active ? 13 : 10} fill={active ? "#f08a5d" : VIOLET} stroke="#fff" strokeWidth="3"
              style={{ filter: "drop-shadow(0 3px 4px rgba(52,44,140,0.3))" }} />
            {m.label && (
              <g transform={`translate(${sx(m.value)} ${Y - 38})`}>
                <rect x={-Math.max(24, m.label.length * 4.6)} y="-15" width={Math.max(48, m.label.length * 9.2)} height="28" rx="14" fill="#fff" stroke={active ? MARKER : VIOLET} strokeWidth="2" />
                <text y="4" textAnchor="middle" fontSize="13.5" fontWeight="800" fill={INK}>{m.label}</text>
              </g>
            )}
            {active && shown && (
              <motion.circle cx={sx(m.value)} cy={Y} r="24" fill="none" stroke={MARKER} strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}

function Table({ v, step, hl }: { v: Extract<BoardVisual, { kind: "table" }>; step: number; hl: number | null }) {
  const big = useBig();
  return (
    <div className={`w-full mx-auto overflow-hidden rounded-[22px] ${big ? "max-w-4xl text-lg sm:text-xl" : "max-w-2xl"}`} style={{ boxShadow: "0 0 0 1px rgba(110,100,210,0.2), 0 18px 34px -22px rgba(52,44,140,0.6)" }}>
      <table className="w-full text-left">
        <thead>
          <tr style={{ background: "linear-gradient(135deg,#8f97f3,#5B6EE8)" }}>
            {v.head.map((h, i) => <th key={i} className={`font-extrabold text-white ${big ? "px-5 py-4 text-base sm:text-lg" : "px-4 py-3 text-sm"}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {v.rows.map((r, i) => {
            const active = hl === i, dim = hl != null && !active;
            return (
              <motion.tr key={i} initial={false} animate={{ opacity: i < step ? (dim ? 0.4 : 1) : 0, x: i < step ? 0 : -12 }} transition={{ duration: 0.4, ease }}
                style={{ background: active ? "#fff4e5" : i % 2 ? "rgba(248,247,255,0.95)" : "#fff", boxShadow: active ? `inset 4px 0 0 ${MARKER}` : undefined }}>
                {r.map((c, j) => {
                  // A cell that names a board picture ("Mango") shows it too.
                  const icon = typeof c === "string" ? c.trim().toLowerCase().replace(/\s+/g, "") : "";
                  return (
                    <td key={j} className={`font-semibold tabular-nums ${big ? "px-5 py-3" : "px-4 py-2.5"}`} style={{ color: INK, borderTop: "1px solid rgba(110,100,210,0.1)" }}>
                      {hasIcon(icon)
                        ? <span className="inline-flex items-center gap-2.5 rounded-full pl-1 pr-3.5 py-1 font-extrabold" style={{ background: "#f4f2ff" }}><BoardIcon name={icon} size={big ? 34 : 26} />{c}</span>
                        : typeof c === "number" || /^\d+(\.\d+)?$/.test(String(c))
                          ? <span className={`font-extrabold ${big ? "text-xl sm:text-2xl" : "text-lg"}`} style={{ color: "#2b2f8f" }}>{c}</span>
                          : c}
                    </td>
                  );
                })}
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Fraction({ v, step }: { v: Extract<BoardVisual, { kind: "fraction" }>; step: number }) {
  const W = 560, H = 160, X = 30, Y = 34, BW = W - 60, BH = 70, parts = Math.max(1, Math.min(24, v.parts));
  return (
    <div className="w-full max-w-[640px] mx-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={v.label ?? `${v.shade} of ${parts} parts`}>
        <rect x={X} y={Y} width={BW} height={BH} rx="16" fill="#fff" stroke="#3b3f8f" strokeWidth="3" style={{ filter: "drop-shadow(0 10px 12px rgba(52,44,140,0.16))" }} />
        {Array.from({ length: parts }).map((_, i) => (
          <motion.rect key={i} x={X + (BW / parts) * i + 3} y={Y + 3} width={BW / parts - 6} height={BH - 6} rx="11" fill="#8b93f0"
            initial={false} animate={{ opacity: step >= 2 && i < v.shade ? 1 : 0, scale: step >= 2 && i < v.shade ? 1 : 0.85 }}
            style={{ transformBox: "fill-box", transformOrigin: "center" }} transition={{ duration: 0.4, delay: step >= 2 ? i * 0.12 : 0 }} />
        ))}
        {Array.from({ length: parts - 1 }).map((_, i) => (
          <motion.line key={i} x1={X + (BW / parts) * (i + 1)} x2={X + (BW / parts) * (i + 1)} y1={Y} y2={Y + BH} stroke="#3b3f8f" strokeWidth="2.5"
            initial={false} animate={{ pathLength: step >= 1 ? 1 : 0 }} transition={{ duration: 0.3, delay: step >= 1 ? i * 0.06 : 0 }} />
        ))}
        {v.label && <motion.text x={W / 2} y={Y + BH + 38} textAnchor="middle" fontSize="20" fontWeight="800" fill={INK} initial={false} animate={{ opacity: step >= 2 ? 1 : 0 }}>{v.label}</motion.text>}
      </svg>
    </div>
  );
}

function Groups({ v, step, hl }: { v: Extract<BoardVisual, { kind: "groups" }>; step: number; hl: number | null }) {
  const each = Math.max(1, Math.min(20, v.each)), n = Math.max(1, Math.min(12, v.groups));
  const icon = each > 12 ? 22 : each > 6 ? 28 : 36;
  const total = Math.min(step, n) * v.each;
  return (
    <div className="w-full flex flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-3 max-w-4xl">
        {Array.from({ length: n }).map((_, g) => {
          const f = focusOf(g, hl);
          return (
            <Focus key={g} show={g < step} {...f} className="rounded-[22px] border p-3 transition-[box-shadow,border-color] duration-300"
              style={{ ...card, ...(f.active ? focusCard : {}), width: each > 9 ? 196 : each > 4 ? 150 : 112 }}>
              <div className="flex flex-wrap justify-center gap-1">
                {Array.from({ length: each }).map((_, k) => (
                  <motion.span key={k} initial={false} animate={{ scale: g < step ? 1 : 0.4, opacity: g < step ? 1 : 0 }}
                    transition={{ delay: g < step ? 0.08 + k * 0.035 : 0, type: "spring", stiffness: 380, damping: 18 }}>
                    <Emoji3D e={v.emoji} size={icon} />
                  </motion.span>
                ))}
              </div>
              <p className="mt-1.5 text-center text-xs font-black" style={{ color: VIOLET }}>{v.each}</p>
            </Focus>
          );
        })}
      </div>
      <motion.div className="rounded-full border px-5 py-2.5 font-display text-lg sm:text-xl font-extrabold flex items-center gap-2"
        style={{ ...card, color: INK }} initial={false} animate={{ opacity: step > 0 ? 1 : 0, y: step > 0 ? 0 : 8 }}>
        <span>{Math.min(step, n)} {Math.min(step, n) === 1 ? "group" : "groups"} × {v.each}</span>
        <span style={{ color: VIOLET }}>=</span>
        <span className="tabular-nums" style={{ color: "#2b2f8f" }}><CountUp key={total} text={String(total)} duration={0.5} /></span>
        {v.label && <span className="text-base font-bold" style={{ color: SOFT }}>{v.label}</span>}
      </motion.div>
    </div>
  );
}

function Equation({ v, step, hl }: { v: Extract<BoardVisual, { kind: "equation" }>; step: number; hl: number | null }) {
  const last = v.parts.length - 1;
  const isOp = (t: string) => /^[+\-−×÷=<>≤≥]$/.test(t.trim());
  return (
    <div className="w-full flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
        {v.parts.map((t, i) => {
          const op = isOp(t), result = i === last && !op, f = focusOf(i, hl);
          return op ? (
            <motion.span key={i} className="font-display text-3xl sm:text-5xl font-black" style={{ color: VIOLET }}
              initial={false} animate={{ opacity: i < step ? (f.dimmed ? 0.35 : 1) : 0, scale: i < step ? 1 : 0.4 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
              {t}
            </motion.span>
          ) : (
            <Focus key={i} show={i < step} {...f} className="rounded-[22px] border px-5 py-3 sm:px-7 sm:py-4 font-display text-3xl sm:text-5xl font-black tabular-nums"
              style={result
                ? { background: "linear-gradient(180deg,#fff8e1,#ffe7a8)", borderColor: "#f2b13a", color: "#7a4b00", boxShadow: "0 0 0 5px rgba(242,177,58,0.18), 0 18px 32px -18px rgba(180,120,10,0.7)" }
                : { ...card, color: INK, ...(f.active ? focusCard : {}) }}>
              {result ? <CountUp text={t} start={i < step} /> : t}
            </Focus>
          );
        })}
      </div>
      {v.note && (
        <motion.p className="max-w-xl text-center text-base sm:text-lg font-semibold" style={{ color: SOFT }}
          initial={false} animate={{ opacity: step >= v.parts.length ? 1 : 0 }}>{v.note}</motion.p>
      )}
    </div>
  );
}

function Sort({ v, step, hl }: { v: Extract<BoardVisual, { kind: "sort" }>; step: number; hl: number | null }) {
  const big = useBig();
  const uid = useId().replace(/:/g, "");
  const n = v.items.length, p = v.predict;
  const predShown = !!p && step > n;
  // The new thing waits with a question mark for a moment, then drops into the basket it's guessed to belong in.
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (!predShown) { setLanded(false); return; }
    const t = window.setTimeout(() => setLanded(true), 1600);
    return () => clearTimeout(t);
  }, [predShown]);
  const spring = { type: "spring", stiffness: 260, damping: 24 } as const;
  const chip = (it: { label: string } & PicT, i: number, waiting: boolean) => (
    <motion.div key={i} layoutId={`${uid}-${i}`} transition={spring}
      className={`relative inline-flex items-center gap-2 rounded-2xl border bg-white font-extrabold ${big ? "pl-2 pr-4 py-2 text-base sm:text-lg" : "pl-1.5 pr-3 py-1.5 text-sm"}`}
      style={{ borderColor: "rgba(110,100,210,0.18)", color: INK, opacity: waiting ? 0.5 : hl != null && hl !== i ? 0.45 : 1,
        boxShadow: hl === i ? "0 0 0 4px rgba(242,155,56,0.25), 0 14px 24px -14px rgba(52,44,140,0.6)" : "0 1px 0 #fff inset, 0 10px 18px -14px rgba(52,44,140,0.6)" }}>
      <Pic p={it} size={big ? 46 : 32} />{it.label}
      {hl === i && !waiting && <MarkerLoop inset={-8} />}
    </motion.div>
  );
  const guess = p && (
    <motion.div key="p" layoutId={`${uid}-p`} transition={spring}
      className={`relative inline-flex items-center gap-2 rounded-2xl border-2 font-extrabold ${big ? "pl-2 pr-4 py-2 text-lg sm:text-xl" : "pl-1.5 pr-3 py-1.5 text-sm"}`}
      style={{ background: "linear-gradient(180deg,#fffaf0,#fff1cc)", borderColor: "#f2b13a", color: "#6b4300", boxShadow: "0 0 0 5px rgba(242,177,58,0.18), 0 16px 26px -14px rgba(180,120,10,0.6)" }}>
      <Pic p={p} size={big ? 56 : 36} />{p.label}
      {!landed && (
        <motion.span className="absolute -top-3 -right-3" animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.15, 1] }} transition={{ duration: 1, repeat: Infinity }}>
          <BoardIcon name="question" size={big ? 34 : 26} />
        </motion.span>
      )}
      {landed && p.note && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-black text-white" style={{ background: "#f2a33a" }}>{p.note}</span>
      )}
    </motion.div>
  );
  const waiting = v.items.map((it, i) => ({ it, i })).filter(({ i }) => i >= step);
  return (
    <LayoutGroup id={uid}>
      <div className={`w-full mx-auto flex flex-col gap-4 ${big ? "max-w-[1100px]" : "max-w-3xl"}`}>
        <div className={`rounded-[22px] border-2 border-dashed px-3 py-3 flex flex-wrap items-center justify-center gap-2.5 ${big ? "min-h-[92px]" : "min-h-[64px]"}`}
          style={{ borderColor: "rgba(125,111,234,0.35)", background: "rgba(255,255,255,0.72)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
          {waiting.length === 0 && !(predShown && !landed) && (
            <span className={`font-extrabold ${big ? "text-lg" : "text-sm"}`} style={{ color: SOFT }}>{predShown ? "A new thing, sorted by the pattern!" : "All sorted!"}</span>
          )}
          {waiting.map(({ it, i }) => chip(it, i, true))}
          {predShown && !landed && guess}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {v.groups.slice(0, 2).map((g, gi) => {
            const inside = v.items.map((it, i) => ({ it, i })).filter(({ it, i }) => i < step && it.g === gi);
            return (
              <div key={gi} className={`relative overflow-hidden rounded-[28px] border-2 flex flex-col gap-3 ${big ? "p-5 min-h-[260px]" : "p-4 min-h-[190px]"}`}
                style={{ background: `linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.8) 55%, ${GROUP_SOFT[gi].replace("0.12", "0.3")} 100%)`, backdropFilter: "blur(14px) saturate(1.4)", WebkitBackdropFilter: "blur(14px) saturate(1.4)",
                  borderColor: `${GROUP[gi]}66`, boxShadow: "0 24px 44px -24px rgba(40,30,120,0.55)" }}>
                {/* The basket's picture, large and faint, behind what lands in it. */}
                <span aria-hidden="true" className="absolute -right-6 -bottom-8 opacity-[0.09] pointer-events-none"><Pic p={hasPic(g) ? g : { icon: "basket" }} size={big ? 220 : 150} style={{ filter: "grayscale(0.2)" }} /></span>
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${GROUP[gi]}, ${toneOf(gi).deep})` }} />
                <div className="relative flex items-center gap-3">
                  <Medallion e={hasPic(g) ? g : { icon: "basket" }} size={big ? 76 : 52} tone={gi} />
                  <p className={`flex-1 font-display font-extrabold ${big ? "text-2xl sm:text-3xl" : "text-xl"}`} style={{ color: INK }}>{g.name}</p>
                  <span className={`rounded-full font-black tabular-nums text-white ${big ? "px-3 py-1 text-base" : "px-2.5 py-0.5 text-sm"}`} style={{ background: GROUP[gi] }}>
                    {inside.length + (landed && p?.g === gi ? 1 : 0)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {inside.map(({ it, i }) => chip(it, i, false))}
                  {landed && p?.g === gi && guess}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </LayoutGroup>
  );
}

// ── The board ────────────────────────────────────────────────────────────────

/** Draws `visual` with `step` parts revealed and item `hl` in focus. */
export function BoardVisualView({ visual, step, hl = null }: { visual: BoardVisual; step: number; hl?: number | null }) {
  switch (visual.kind) {
    case "title": return <Title v={visual} />;
    case "cards": return <Cards v={visual} step={step} hl={hl} />;
    case "flow": return <Flow v={visual} step={step} hl={hl} />;
    case "steps": return <Steps v={visual} step={step} hl={hl} />;
    case "sort": return <Sort v={visual} step={step} hl={hl} />;
    case "compare": return <Compare v={visual} step={step} hl={hl} />;
    case "scatter": return <Scatter v={visual} step={step} hl={hl} />;
    case "bars": return <Bars v={visual} step={step} hl={hl} />;
    case "numberline": return <NumberLine v={visual} step={step} hl={hl} />;
    case "table": return <Table v={visual} step={step} hl={hl} />;
    case "fraction": return <Fraction v={visual} step={step} />;
    case "groups": return <Groups v={visual} step={step} hl={hl} />;
    case "equation": return <Equation v={visual} step={step} hl={hl} />;
  }
}

/** The explanation canvas: a frosted board with a faint dot grid and slowly
 *  drifting colour behind it. `header` sits along the top (scene title etc.).
 *  A new `sceneKey` slides the next drawing in. */
export function BoardCanvas({ sceneKey, children, className = "", header, tone = 0, scenery = false }: {
  sceneKey: string | number; children: ReactNode; className?: string; header?: ReactNode; tone?: number;
  /** Paint a landscape behind the board (a different one for each `tone`) and make the cards glassy. */
  scenery?: boolean;
}) {
  const blobs = [["#c9c1ff", "#bfe0ff", "#ffd6e7"], ["#bfe9d6", "#c9c1ff", "#ffe2bf"], ["#ffd6e7", "#bfe0ff", "#c9c1ff"], ["#ffe2bf", "#c9c1ff", "#bfe9d6"]][tone % 4];
  const uid = useId().replace(/:/g, "");
  return (
    <div className={`relative overflow-hidden rounded-[30px] border flex flex-col ${scenery ? "board-scenic" : ""} ${className}`}
      style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.94), rgba(249,248,255,0.92))", borderColor: "rgba(255,255,255,0.95)",
        boxShadow: "0 40px 80px -40px rgba(40,34,110,0.45), 0 2px 0 #fff inset, 0 0 0 1px rgba(125,111,234,0.08)" }}>
      {scenery && (
        <motion.div key={tone} aria-hidden="true" className="absolute inset-0 pointer-events-none" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease }}>
          <Scenery tone={tone} id={uid} />
          {/* A soft light in the middle, so whatever is drawn there reads clearly. */}
          <span className="absolute inset-0" style={{ background: "radial-gradient(ellipse 62% 58% at 50% 46%, rgba(255,255,255,0.55), rgba(255,255,255,0) 70%)" }} />
        </motion.div>
      )}
      <div aria-hidden="true" className={`absolute inset-0 pointer-events-none ${scenery ? "hidden" : ""}`}>
        <span className="board-blob board-blob-a" style={{ background: blobs[0] }} />
        <span className="board-blob board-blob-b" style={{ background: blobs[1] }} />
        <span className="board-blob board-blob-c" style={{ background: blobs[2] }} />
        <span className="absolute inset-0" style={{ background: "radial-gradient(circle, rgba(125,111,234,0.13) 1.2px, transparent 1.3px) 0 0 / 24px 24px" }} />
      </div>
      {header && <div className="relative z-10 shrink-0">{header}</div>}
      <div className="relative flex-1 min-h-0">
        {/* The new scene replaces the old one at once and slides in. No exit animation:
            a scene whose exit never finished (the sort board's could hang) left the board blank. */}
        <motion.div key={sceneKey} className="absolute inset-0 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
          initial={{ opacity: 0, x: 28, filter: "blur(6px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.4, ease }}>
          <div className="w-full my-auto">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
