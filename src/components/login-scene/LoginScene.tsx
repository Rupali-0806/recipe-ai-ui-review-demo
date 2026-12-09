// The sign-in page's backdrop, rebuilt as live UI instead of the static
// login-bg.png. The pastel app background (PastelArt) sits underneath,
// and every card that used to be painted into the picture — the Class A/B
// scatter plot, the Observe → Test & Improve flow, the icon rail, the
// matrix, the data table, Explore Data with its metrics, the neural
// network, the loss curve, "From Data to Decisions", the books, plants and
// desks — is a component placed at the same spot it had in the picture.
//
// Everything is laid out on a 1672 × 941 stage (the picture's own size) that
// is scaled to cover the viewport and centred, exactly like the old
// <img className="object-cover">, so the page looks the same at every size.
// The cards then come alive in the spirit of Aceternity's 3D cards and
// Magic UI's animated beams, number tickers and dot patterns: they float,
// points twinkle, signals travel through the network, the loss curve draws
// itself and the metrics count up. Motion is switched off for people who
// ask their system for reduced motion.
import { PastelArt } from "@/components/ui/PastelArt";
import { motion, useReducedMotion } from "framer-motion";
import { Code2, Lightbulb } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

const W = 1672;
const H = 941;
const INK = "#1F2a4f";
const BLUE = "#6b9be6";
const PINK = "#ef8a92";
const GREEN = "#7fb79c";
const PEACH = "#f2c48a";
const LAVENDER = "#b9a8ea";

function useCoverScale() {
  const get = () => Math.max(window.innerWidth / W, window.innerHeight / H);
  const [scale, setScale] = useState(() => (typeof window === "undefined" ? 1 : get()));
  useEffect(() => {
    const on = () => setScale(get());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return scale;
}

// ── Building blocks ──────────────────────────────────────────────────────────

/** A frosted card on the stage, optionally sheared like the cards in the picture. */
function Glass({ x, y, w, h, skew = 0, float = 0, children, style, radius = 18 }: {
  x: number; y: number; w: number; h: number; skew?: number; float?: number; radius?: number;
  children?: ReactNode; style?: CSSProperties;
}) {
  const still = useReducedMotion();
  return (
    <motion.div className="absolute" style={{ left: x, top: y, width: w, height: h }}
      animate={still ? undefined : { y: [0, -5, 0] }}
      transition={{ duration: 7 + (float % 3), delay: float, repeat: Infinity, ease: "easeInOut" }}>
      <div className="relative w-full h-full overflow-hidden border"
        style={{
          transform: skew ? `skewY(${skew}deg)` : undefined, transformOrigin: "top left", borderRadius: radius,
          background: "rgba(255,255,255,0.6)", borderColor: "rgba(255,255,255,0.78)",
          backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
          boxShadow: "0 18px 40px -22px rgba(40,50,90,0.35), inset 0 1px 0 rgba(255,255,255,0.7)", ...style,
        }}>
        {children}
      </div>
    </motion.div>
  );
}

/** Magic UI-style number ticker: counts up to `to` once. */
function Ticker({ to, decimals = 2, delay = 0 }: { to: number; decimals?: number; delay?: number }) {
  const still = useReducedMotion();
  const [v, setV] = useState(still ? to : 0);
  useEffect(() => {
    if (still) { setV(to); return; }
    let raf = 0;
    const t0 = performance.now() + delay * 1000;
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 1400));
      setV(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay, still]);
  return <>{v.toFixed(decimals)}</>;
}

const loop = (still: boolean | null, duration: number, delay = 0) =>
  still ? { duration: 0 } : { duration, delay, repeat: Infinity, ease: "easeInOut" as const };

// ── Left side ────────────────────────────────────────────────────────────────

const CLASS_A = [[52, 98], [68, 76], [86, 96], [100, 70], [110, 92], [76, 118], [96, 122], [60, 132], [118, 116], [84, 146], [104, 140]];
const CLASS_B = [[150, 150], [168, 130], [186, 148], [204, 128], [222, 150], [176, 172], [196, 168], [214, 176], [160, 192], [190, 196], [232, 188], [206, 206]];
const LINKS_A = [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5], [5, 6], [4, 8], [6, 9], [6, 10], [5, 7]];
const LINKS_B = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 6], [5, 6], [6, 7], [5, 8], [6, 9], [7, 10], [9, 11]];

function ScatterCard() {
  const still = useReducedMotion();
  return (
    <Glass x={193} y={15} w={282} h={238} skew={16} float={0.4}>
      <svg viewBox="0 0 282 238" className="absolute inset-0 w-full h-full">
        <path d="M30 22 V214 H252" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <motion.path d="M150 30 C 142 90, 116 140, 70 214" fill="none" stroke="#c46a7a" strokeWidth="1.8" strokeDasharray="6 6"
          animate={still ? undefined : { strokeDashoffset: [0, -24] }} transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }} />
        {LINKS_A.map(([a, b], i) => <line key={`la${i}`} x1={CLASS_A[a][0]} y1={CLASS_A[a][1]} x2={CLASS_A[b][0]} y2={CLASS_A[b][1]} stroke={BLUE} strokeWidth="1.6" />)}
        {LINKS_B.map(([a, b], i) => <line key={`lb${i}`} x1={CLASS_B[a][0]} y1={CLASS_B[a][1]} x2={CLASS_B[b][0]} y2={CLASS_B[b][1]} stroke={PINK} strokeWidth="1.6" />)}
        {CLASS_A.map(([cx, cy], i) => (
          <motion.circle key={`a${i}`} cx={cx} cy={cy} r={5.5} fill={BLUE}
            initial={{ r: 5.5 }}
            animate={still ? undefined : { r: [5.5, 6.8, 5.5] }} transition={loop(still, 2.6, i * 0.23)} />
        ))}
        {CLASS_B.map(([cx, cy], i) => (
          <motion.circle key={`b${i}`} cx={cx} cy={cy} r={5.5} fill={PINK}
            initial={{ r: 5.5 }}
            animate={still ? undefined : { r: [5.5, 6.8, 5.5] }} transition={loop(still, 2.6, 0.4 + i * 0.21)} />
        ))}
        <circle cx="194" cy="58" r="6" fill={BLUE} />
        <text x="208" y="63" fontSize="14" fill={INK} fontFamily="Plus Jakarta Sans, sans-serif">Class A</text>
        <circle cx="194" cy="82" r="6" fill={PINK} />
        <text x="208" y="87" fontSize="14" fill={INK} fontFamily="Plus Jakarta Sans, sans-serif">Class B</text>
      </svg>
    </Glass>
  );
}

const FLOW = [
  { label: "Observe", bg: "#f5b3b5", w: 116 },
  { label: "Find Patterns", bg: "#bcd0f1", w: 120 },
  { label: "Make a Prediction", bg: "#b5dcc5", w: 146 },
  { label: "Test & Improve", bg: "#cfc3ef", w: 134 },
];

function FlowCard() {
  const still = useReducedMotion();
  const [on, setOn] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setOn((i) => (i + 1) % FLOW.length), 1600);
    return () => clearInterval(id);
  }, [still]);
  return (
    <Glass x={235} y={283} w={250} h={262} skew={10} float={1.6}>
      <div className="absolute left-[55px] top-[28px] flex flex-col items-start">
        {FLOW.map((f, i) => (
          <div key={f.label} className="flex flex-col items-center" style={{ width: f.w }}>
            <motion.div className="w-full rounded-[6px] text-center text-[15px] py-[9px]"
              style={{ background: f.bg, color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}
              animate={{ boxShadow: on === i ? "0 0 0 3px rgba(255,255,255,0.9), 0 8px 18px -8px rgba(40,50,90,0.6)" : "0 0 0 0 rgba(0,0,0,0)", scale: on === i ? 1.04 : 1 }}
              transition={{ duration: 0.35 }}>
              {f.label}
            </motion.div>
            {i < FLOW.length - 1 && <span className="text-[14px] leading-[18px]" style={{ color: INK }}>↓</span>}
          </div>
        ))}
      </div>
      <svg viewBox="0 0 250 262" className="absolute inset-0 w-full h-full pointer-events-none">
        <motion.path d="M196 232 C 226 222, 232 182, 208 168" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round"
          strokeDasharray="70" animate={still ? undefined : { strokeDashoffset: [70, 0, 0] }} transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.5, 1] }} />
        <path d="M206 160 L 208 168 L 216 165" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Glass>
  );
}

function RailTile({ y, children, delay }: { y: number; children: ReactNode; delay: number }) {
  return (
    <Glass x={25} y={y} w={74} h={72} float={delay} radius={14}
      style={{ background: "rgba(255,255,255,0.92)", boxShadow: "0 12px 26px -16px rgba(40,50,90,0.45)" }}>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </Glass>
  );
}

function IconRail() {
  const still = useReducedMotion();
  return (
    <>
      <RailTile y={238} delay={0.2}>
        <svg width="44" height="40" viewBox="0 0 44 40" fill="none" stroke="#4b4fa3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 6c-4-3-10-1-10 4-5 0-7 6-4 9-3 3-1 9 4 9 0 4 6 6 10 3z" />
          <path d="M23 6c4-3 10-1 10 4 5 0 7 6 4 9 3 3 1 9-4 9 0 4-6 6-10 3z" />
          <path d="M15 14c2 0 4 2 4 4M29 14c-2 0-4 2-4 4M14 24c2-1 4 0 5 2M30 24c-2-1-4 0-5 2M22 6v25" />
        </svg>
      </RailTile>
      <RailTile y={327} delay={1.1}>
        <svg width="40" height="36" viewBox="0 0 40 36">
          {[[4, 20, 16], [16, 12, 24], [28, 4, 32]].map(([x, yy, h], i) => (
            <motion.rect key={i} x={x} width="9" rx="1.5" fill="#3f8a6f" y={yy} height={h}
              style={{ originY: 1, transformBox: "fill-box" }}
              animate={still ? undefined : { scaleY: [1, 0.72, 1] }} transition={loop(still, 2.4, i * 0.3)} />
          ))}
        </svg>
      </RailTile>
      <RailTile y={412} delay={0.7}>
        <motion.svg width="42" height="42" viewBox="0 0 24 24" fill="#ec7b6e"
          animate={still ? undefined : { rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }}>
          <path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.3 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.3 2.6h4l.3-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)" />
        </motion.svg>
      </RailTile>
      <RailTile y={497} delay={1.8}>
        <Code2 className="w-10 h-10" style={{ color: "#3d4594" }} strokeWidth={2.2} />
      </RailTile>
    </>
  );
}

const MATRIX = [[1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 1, 1]];

function MatrixCard() {
  const still = useReducedMotion();
  const [cell, setCell] = useState(-1);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setCell((c) => (c + 5) % 16), 1300);
    return () => clearInterval(id);
  }, [still]);
  return (
    <Glass x={38} y={583} w={216} h={140} float={2.3} style={{ background: "rgba(255,255,255,0.86)" }}>
      <div className="absolute inset-0 flex items-center gap-3 pl-6" style={{ color: INK }}>
        <span className="text-[30px] font-bold" style={{ fontFamily: "Playfair Display, Georgia, serif" }}>X =</span>
        <div className="relative px-2.5 py-1">
          <span className="absolute left-0 top-0 bottom-0 w-2 border-l-2 border-t-2 border-b-2" style={{ borderColor: INK }} />
          <span className="absolute right-0 top-0 bottom-0 w-2 border-r-2 border-t-2 border-b-2" style={{ borderColor: INK }} />
          <div className="grid grid-cols-4 gap-x-[13px] gap-y-[2px] text-[17px] leading-[22px]" style={{ fontFamily: "Georgia, serif" }}>
            {MATRIX.flat().map((v, i) => (
              <motion.span key={i} className="text-center w-3"
                animate={{ color: cell === i ? "#5B6EE8" : INK, scale: cell === i ? 1.25 : 1 }} transition={{ duration: 0.3 }}>{v}</motion.span>
            ))}
          </div>
        </div>
      </div>
    </Glass>
  );
}

const TABLE = [["1", "0.5", "1.2", "0"], ["2", "1.0", "0.8", "1"], ["3", "0.3", "1.5", "0"], ["4", "0.8", "1.1", "1"], ["…", "…", "…", "1"]];

function TableCard() {
  const still = useReducedMotion();
  const [row, setRow] = useState(-1);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setRow((r) => (r + 1) % TABLE.length), 1100);
    return () => clearInterval(id);
  }, [still]);
  const head = [["A", "#f3a1a6"], ["B", "#c3b2ee"], ["C", "#f6c690"], ["D", "#8db6ea"]];
  return (
    <Glass x={263} y={583} w={214} h={178} skew={-2} float={2.9} style={{ background: "rgba(255,255,255,0.86)" }}>
      <div className="absolute left-[12px] right-[12px] top-[14px] text-[13px]" style={{ color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}>
        <div className="grid grid-cols-[28px_1fr_1fr_1fr] gap-[2px]">
          {head.map(([h, c]) => <div key={h} className="text-center py-[3px] text-white font-semibold" style={{ background: c }}>{h}</div>)}
        </div>
        {TABLE.map((r, i) => (
          <motion.div key={i} className="grid grid-cols-[28px_1fr_1fr_1fr] gap-[2px] border-b" style={{ borderColor: "rgba(31,42,79,0.08)" }}
            animate={{ backgroundColor: row === i ? "rgba(91,110,232,0.12)" : "rgba(255,255,255,0)" }} transition={{ duration: 0.3 }}>
            {r.map((c, j) => <div key={j} className="text-center py-[4px]">{c}</div>)}
          </motion.div>
        ))}
      </div>
    </Glass>
  );
}

function Leaves({ x, y, flip = false, scale = 1, delay = 0 }: { x: number; y: number; flip?: boolean; scale?: number; delay?: number }) {
  const still = useReducedMotion();
  return (
    <motion.svg className="absolute" style={{ left: x, top: y, transformOrigin: flip ? "100% 100%" : "0% 100%" }}
      width={150 * scale} height={170 * scale} viewBox="0 0 150 170"
      animate={still ? undefined : { rotate: [0, flip ? -2.5 : 2.5, 0] }} transition={loop(still, 6, delay)}>
      <g transform={flip ? "translate(150 0) scale(-1 1)" : undefined}>
        <path d="M10 165 C 30 120, 60 80, 118 60 C 96 104, 62 140, 10 165 Z" fill="#5f9a77" />
        <path d="M10 165 C 30 120, 60 80, 118 60" fill="none" stroke="#3f7458" strokeWidth="2" />
        <path d="M8 168 C 10 110, 30 60, 70 20 C 72 80, 50 130, 8 168 Z" fill="#76b08e" />
        <path d="M8 168 C 10 110, 30 60, 70 20" fill="none" stroke="#4d8768" strokeWidth="2" />
        <path d="M6 168 C 40 150, 90 140, 140 132 C 104 162, 54 172, 6 168 Z" fill="#4f8a68" />
      </g>
    </motion.svg>
  );
}

function Book({ x, y, w, h, cover, pages = "#fbf6ef" }: { x: number; y: number; w: number; h: number; cover: string; pages?: string }) {
  return (
    <div className="absolute rounded-[4px]" style={{ left: x, top: y, width: w, height: h, background: cover, boxShadow: "0 4px 8px -4px rgba(40,30,30,0.4)" }}>
      <div className="absolute right-[-2px] top-[4px] bottom-[4px] w-[70%] rounded-l-[2px]"
        style={{ background: `repeating-linear-gradient(180deg, ${pages} 0 3px, #e9e1d6 3px 4px)` }} />
      <div className="absolute left-0 top-0 bottom-0 w-[30%] rounded-l-[4px]" style={{ background: cover }} />
    </div>
  );
}

function Desk({ side }: { side: "left" | "right" }) {
  const top = side === "left"
    ? "polygon(0% 0%, 92% 0%, 100% 13%, 0% 13%)"
    : "polygon(4% 18%, 100% 0%, 100% 14%, 4% 32%)";
  return side === "left" ? (
    <div className="absolute" style={{ left: 0, top: 826, width: 566, height: 115 }}>
      <div className="absolute inset-x-0 top-0 h-[17px]" style={{ background: "linear-gradient(180deg,#9a6a5e,#865a50)", clipPath: top }} />
      <div className="absolute left-0 top-[15px] w-[540px] h-[22px]" style={{ background: "#7a5048" }} />
      <div className="absolute left-0 top-[37px] w-[520px] bottom-0" style={{ background: "linear-gradient(180deg,#6d463f,#5e3c36)" }} />
    </div>
  ) : (
    <div className="absolute" style={{ left: 1015, top: 818, width: 657, height: 123 }}>
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#9a6a5e,#865a50)", clipPath: "polygon(1% 34%, 100% 0%, 100% 18%, 1% 50%)" }} />
      <div className="absolute inset-0" style={{ background: "#7a5048", clipPath: "polygon(1% 50%, 100% 18%, 100% 34%, 1% 66%)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#6d463f,#5e3c36)", clipPath: "polygon(3% 66%, 100% 34%, 100% 100%, 3% 100%)" }} />
    </div>
  );
}

// ── Right side ───────────────────────────────────────────────────────────────

const PTS = [[60, 166, 1], [74, 150, 1], [86, 158, 0], [96, 136, 1], [104, 146, 0], [112, 120, 1], [124, 130, 1], [134, 112, 0], [146, 98, 1],
  [156, 106, 1], [166, 84, 1], [176, 92, 0], [186, 70, 1], [196, 62, 1], [208, 48, 1], [70, 178, 0], [140, 140, 0], [98, 112, 1], [150, 74, 1], [118, 158, 0]];

function ExploreCard() {
  const still = useReducedMotion();
  return (
    <Glass x={1150} y={134} w={382} h={214} skew={-8} float={0.9}>
      <div className="absolute left-[20px] top-[16px] text-[20px] font-semibold" style={{ color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}>Explore Data</div>
      <svg viewBox="0 0 230 200" className="absolute left-[10px] top-[30px] w-[230px] h-[180px]">
        <path d="M28 14 V188 H214" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <polygon points="40,184 214,40 214,20 40,170" fill={PINK} opacity="0.22" />
        {PTS.map(([x, y, b], i) => (
          <motion.circle key={i} cx={x} cy={y} r={5} fill={b ? BLUE : PINK}
            initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.05, duration: 0.35 }} />
        ))}
        <motion.line x1="40" y1="180" x2="214" y2="42" stroke={INK} strokeWidth="1.8" strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1, duration: 1.2 }} />
        {!still && (
          <motion.circle r="4" fill="#fff" stroke={INK} strokeWidth="1.5"
            initial={{ cx: 40, cy: 180 }}
            animate={{ cx: [40, 214, 40], cy: [180, 42, 180] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 2.4 }} />
        )}
      </svg>
      <div className="absolute right-[14px] top-[18px] w-[128px] h-[150px] rounded-[12px] border px-3 py-2 grid grid-cols-[1fr_auto] gap-y-[6px] items-center text-[16px]"
        style={{ background: "rgba(255,255,255,0.75)", borderColor: "rgba(255,255,255,0.9)", color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}>
        <span>R²</span><span><Ticker to={0.87} delay={0.6} /></span>
        <span>MAE</span><span><Ticker to={0.24} delay={0.75} /></span>
        <span>RMSE</span><span><Ticker to={0.31} delay={0.9} /></span>
        <span>ACC</span><span><Ticker to={0.92} delay={1.05} /></span>
      </div>
    </Glass>
  );
}

const IN = [[38, 70], [38, 108], [38, 151]];
const HID = [[120, 57], [120, 88], [120, 126], [120, 162]];
const OUT = [202, 104];

function NeuralCard() {
  const still = useReducedMotion();
  const edges = [...IN.flatMap((a) => HID.map((b) => [a, b])), ...HID.map((b) => [b, OUT])] as [number[], number[]][];
  return (
    <Glass x={1179} y={330} w={361} h={202} skew={-2} float={2}>
      <svg viewBox="0 0 361 202" className="absolute inset-0 w-full h-full">
        {edges.map(([a, b], i) => (
          <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={i < 12 ? "#e8b977" : "#9aa6d8"} strokeWidth="1.3" opacity="0.8" />
        ))}
        {!still && edges.filter((_, i) => i % 3 === 0).map(([a, b], i) => (
          <motion.circle key={`s${i}`} r="3" fill="#5B6EE8"
            initial={{ cx: a[0], cy: a[1] }}
            animate={{ cx: [a[0], b[0]], cy: [a[1], b[1]], opacity: [0, 1, 0] }}
            transition={{ duration: 1.6, delay: (i % 7) * 0.35, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" }} />
        ))}
        {IN.map(([x, y], i) => <circle key={`i${i}`} cx={x} cy={y} r={12} fill={[BLUE, GREEN, PINK][i]} />)}
        {HID.map(([x, y], i) => (
          <motion.circle key={`h${i}`} cx={x} cy={y} r={12} fill={PEACH}
            initial={{ r: 12 }}
            animate={still ? undefined : { r: [12, 13.5, 12] }} transition={loop(still, 2, i * 0.4)} />
        ))}
        <motion.circle cx={OUT[0]} cy={OUT[1]} r={13} fill={LAVENDER} stroke="#9583db" strokeWidth="1.5"
          initial={{ r: 13 }}
          animate={still ? undefined : { r: [13, 15, 13] }} transition={loop(still, 2.2, 0.6)} />
        {[["Input", BLUE, 67], ["Hidden", PEACH, 101], ["Output", PINK, 136]].map(([l, c, y]) => (
          <g key={l as string}>
            <circle cx="254" cy={y as number} r="9" fill={c as string} />
            <text x="276" y={(y as number) + 6} fontSize="16" fill={INK} fontFamily="Plus Jakarta Sans, sans-serif">{l}</text>
          </g>
        ))}
      </svg>
    </Glass>
  );
}

function LossCard() {
  const still = useReducedMotion();
  return (
    <Glass x={1045} y={548} w={188} h={164} float={1.3}>
      <div className="absolute left-[20px] top-[14px] text-[18px] font-semibold" style={{ color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}>Loss</div>
      <svg viewBox="0 0 188 164" className="absolute inset-0 w-full h-full">
        <path d="M22 48 V134 H170" fill="none" stroke={INK} strokeWidth="1.6" />
        <motion.path d="M24 52 C 40 96, 70 122, 168 128" fill="none" stroke={PINK} strokeWidth="2.2" strokeLinecap="round"
          animate={still ? undefined : { pathLength: [0, 1, 1] }} transition={{ duration: 4, repeat: Infinity, times: [0, 0.55, 1] }} />
        <path d="M30 58 C 56 92, 96 112, 168 120" fill="none" stroke={PINK} strokeWidth="1.6" strokeDasharray="5 4" opacity="0.8" />
        <text x="96" y="152" fontSize="12" textAnchor="middle" fill={INK} fontFamily="Plus Jakarta Sans, sans-serif">Epochs</text>
      </svg>
    </Glass>
  );
}

function DecisionsCard() {
  const still = useReducedMotion();
  const [on, setOn] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setOn((i) => (i + 1) % 4), 1400);
    return () => clearInterval(id);
  }, [still]);
  const steps = [
    { label: "Collect", bg: "#4f509f", icon: (
      <svg width="26" height="28" viewBox="0 0 26 28" fill="none" stroke="#fff" strokeWidth="2"><ellipse cx="13" cy="5" rx="10" ry="4" /><path d="M3 5v18c0 2.2 4.5 4 10 4s10-1.8 10-4V5M3 11c0 2.2 4.5 4 10 4s10-1.8 10-4M3 17c0 2.2 4.5 4 10 4s10-1.8 10-4" /></svg>
    ) },
    { label: "Analyse", bg: "#6a9de0", icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="8" /><path d="M18 18l7 7" /></svg>
    ) },
    { label: "Learn", bg: "#f0c068", icon: <Lightbulb className="w-7 h-7 text-white" strokeWidth={2.2} /> },
    { label: "Apply", bg: "#f2a0a8", icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#c6464f" strokeWidth="2.2" strokeLinecap="round"><circle cx="15" cy="15" r="10" /><circle cx="15" cy="15" r="4" /><path d="M15 15l9-9M20 5h4v4" /></svg>
    ) },
  ];
  return (
    <Glass x={1240} y={532} w={402} h={178} float={2.6}>
      <div className="absolute left-[18px] top-[24px] text-[18px] font-semibold" style={{ color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}>From Data to Decisions</div>
      <div className="absolute left-[16px] right-[16px] top-[68px] flex items-start justify-between">
        {steps.map((s, i) => (
          <div key={s.label} className="flex items-start">
            <div className="flex flex-col items-center w-[64px]">
              <motion.div className="w-[62px] h-[62px] rounded-full flex items-center justify-center" style={{ background: s.bg }}
                animate={{ scale: on === i ? 1.1 : 1, boxShadow: on === i ? `0 0 0 6px ${s.bg}40` : "0 0 0 0 rgba(0,0,0,0)" }} transition={{ duration: 0.35 }}>
                {s.icon}
              </motion.div>
              <span className="mt-2 text-[15px]" style={{ color: INK, fontFamily: "Plus Jakarta Sans, sans-serif" }}>{s.label}</span>
            </div>
            {i < steps.length - 1 && <span className="mt-[18px] mx-[8px] text-[20px]" style={{ color: INK }}>→</span>}
          </div>
        ))}
      </div>
    </Glass>
  );
}

function Pipeline() {
  const still = useReducedMotion();
  const words = ["Data", "Patterns", "Predictions", "Real Impact"];
  return (
    <div className="absolute flex items-center gap-[18px] text-[16px]"
      style={{ left: 1152, top: 88, transform: "skewY(-8deg)", transformOrigin: "left center", color: "rgba(31,42,79,0.62)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
      {words.map((w, i) => (
        <span key={w} className="flex items-center gap-[18px]">
          <motion.span animate={still ? undefined : { color: ["rgba(31,42,79,0.62)", "#5B6EE8", "rgba(31,42,79,0.62)"] }}
            transition={{ duration: 1.2, delay: i * 1.2, repeat: Infinity, repeatDelay: 3.6 }}>{w}</motion.span>
          {i < words.length - 1 && <span>→</span>}
        </span>
      ))}
    </div>
  );
}

function BulbTile() {
  const still = useReducedMotion();
  return (
    <motion.div className="absolute flex items-center justify-center rounded-[18px]"
      style={{ left: 1570, top: 24, width: 78, height: 92, transform: "skewY(-6deg)",
        background: "linear-gradient(160deg,#6a73c4 0%,#4b55a8 100%)", boxShadow: "0 16px 30px -14px rgba(60,70,150,0.7)" }}
      animate={still ? undefined : { boxShadow: ["0 16px 30px -14px rgba(60,70,150,0.7)", "0 16px 40px -8px rgba(120,130,240,0.85)", "0 16px 30px -14px rgba(60,70,150,0.7)"] }}
      transition={loop(still, 3)}>
      <Lightbulb className="w-11 h-11 text-white" strokeWidth={1.8} />
    </motion.div>
  );
}

// ── The stage ────────────────────────────────────────────────────────────────

// On laptop and desktop screens the cards are split in two groups so they use the whole
// screen: the left group is pinned to the left edge and the right group to the
// right edge, both sitting on the bottom edge (the desks stay grounded), at one
// shared size — the largest that fills the screen height while keeping both
// groups clear of the centred sign-in card. The pastel artwork covers the whole
// screen behind them. Below 1024px wide (tablets, phones) the original single
// scene, scaled to cover the screen, is shown instead.
// Inner edges of the groups, in stage units (measured from their cards):
const LEFT_INNER = 485;          // right edge of the left group's cards
const RIGHT_INNER = W - 1045;    // the right group's width from the right edge
const CARD_HALF = 190;           // half the sign-in card's width (380px)
const CLEARANCE = 48;            // minimum gap between the cards and the sign-in card

function useViewport() {
  const get = () => (typeof window === "undefined" ? { w: 1440, h: 900 } : { w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(get);
  useEffect(() => {
    const on = () => setVp(get());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
}

// The left group is narrower than the right (its cards end 485 units from the
// edge, the right group's 627). When the groups are pinned to the screen edges,
// `spread` moves the left floating cards in by the difference (and the icon rail
// by half) so both gaps beside the sign-in card match; books and desk stay put.
const SPREAD = RIGHT_INNER - LEFT_INNER;

function LeftGroup({ spread = false }: { spread?: boolean }) {
  const cards = { transform: spread ? `translateX(${SPREAD}px)` : undefined };
  const rail = { transform: spread ? `translateX(${SPREAD / 2}px)` : undefined };
  return (
    <>
      {/* Left */}
      <div className="absolute inset-0" style={cards}>
        <div className="absolute" style={{ left: 161, top: 0, width: 2, height: 592, background: "rgba(255,255,255,0.75)" }} />
        <ScatterCard />
        <FlowCard />
        <MatrixCard />
        <TableCard />
      </div>
      <div className="absolute inset-0" style={rail}>
        <IconRail />
      </div>
      <Leaves x={-8} y={628} scale={0.82} delay={0.5} />
      <Book x={-6} y={742} w={186} h={48} cover="#5a6db8" />
      <Book x={-6} y={790} w={222} h={34} cover="#e48a8f" />
      <Book x={-6} y={822} w={236} h={40} cover="#f1c58e" />
      <Desk side="left" />
    </>
  );
}

function RightGroup() {
  return (
    <>
      {/* Right */}
      <Pipeline />
      <BulbTile />
      <ExploreCard />
      <NeuralCard />
      <LossCard />
      <DecisionsCard />
      <Leaves x={1508} y={628} scale={1.05} flip delay={1.4} />
      <Book x={1484} y={786} w={200} h={48} cover="#6a6fc0" />
      <Book x={1474} y={834} w={210} h={44} cover="#e7868c" />
      <Desk side="right" />
    </>
  );
}

export function LoginScene() {
  const scale = useCoverScale();
  const { w, h } = useViewport();
  const stage = { width: W, height: H };
  const wide = w >= 1024;
  // One size for both groups: fill the height while staying CLEARANCE away from the
  // sign-in card — but never below 85% of full height, so on narrower laptops the
  // cards may tuck slightly under the glass card rather than shrink into the corners.
  const fit = h / H;
  const side = Math.min(fit, Math.max((w / 2 - CARD_HALF - CLEARANCE) / RIGHT_INNER, fit * 0.85));
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute left-1/2 top-1/2" style={{ ...stage, transform: `translate(-50%, -50%) scale(${scale})` }}>
        <PastelArt />
      </div>
      {wide ? (
        <>
          <div className="absolute left-0 bottom-0" style={{ ...stage, transformOrigin: "0 100%", transform: `scale(${side})` }}>
            <LeftGroup spread />
          </div>
          <div className="absolute right-0 bottom-0" style={{ ...stage, transformOrigin: "100% 100%", transform: `scale(${side})` }}>
            <RightGroup />
          </div>
        </>
      ) : (
        <div className="absolute left-1/2 top-1/2" style={{ ...stage, transform: `translate(-50%, -50%) scale(${scale})` }}>
          <LeftGroup />
          <RightGroup />
        </div>
      )}
    </div>
  );
}
