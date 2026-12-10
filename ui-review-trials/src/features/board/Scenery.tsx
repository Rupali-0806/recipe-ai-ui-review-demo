// Painted landscapes behind the board, one per part of a guide, so each part
// feels like a place: a forest at dawn, a meadow, a cricket ground at sunset,
// a village at twilight, an orchard, a sunrise of open doors. Drawn as layered
// SVG (sky, sun, clouds, hills, trees) with slow drifting and twinkling; the
// board's cards sit on top like frosted glass.
import type { ReactNode } from "react";

const W = 1600, H = 900;

function Cloud({ x, y, s = 1, o = 0.95, slow = false }: { x: number; y: number; s?: number; o?: number; slow?: boolean }) {
  return (
    <g className={slow ? "sc-drift-slow" : "sc-drift"} opacity={o}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx="0" cy="18" rx="92" ry="22" fill="#fff" />
        <circle cx="-38" cy="6" r="30" fill="#fff" />
        <circle cx="4" cy="-8" r="42" fill="#fff" />
        <circle cx="46" cy="8" r="28" fill="#fff" />
        <ellipse cx="0" cy="30" rx="80" ry="8" fill="#000" opacity="0.04" />
      </g>
    </g>
  );
}

function Pine({ x, y, h, c, d }: { x: number; y: number; h: number; c: string; d?: string }) {
  const w = h * 0.46;
  return (
    <g className="sc-sway" style={{ transformOrigin: `${x}px ${y}px` }}>
      <rect x={x - h * 0.03} y={y - h * 0.12} width={h * 0.06} height={h * 0.14} rx="2" fill={d ?? c} opacity="0.9" />
      <path d={`M${x} ${y - h} L${x + w * 0.55} ${y - h * 0.55} H${x + w * 0.3} L${x + w} ${y - h * 0.1} H${x - w} L${x - w * 0.3} ${y - h * 0.55} H${x - w * 0.55} Z`} fill={c} />
      {d && <path d={`M${x} ${y - h} L${x + w * 0.55} ${y - h * 0.55} H${x + w * 0.3} L${x + w} ${y - h * 0.1} H${x}Z`} fill={d} opacity="0.35" />}
    </g>
  );
}

function RoundTree({ x, y, s = 1, leaf, dark, fruit }: { x: number; y: number; s?: number; leaf: string; dark: string; fruit?: string }) {
  return (
    <g className="sc-sway" style={{ transformOrigin: `${x}px ${y}px` }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-7 0 L-5 -58 Q0 -62 5 -58 L7 0Z" fill="#a8775a" />
        <path d="M0 -40 L-22 -64 M2 -34 L20 -56" stroke="#a8775a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="0" cy="-92" r="46" fill={leaf} />
        <circle cx="-34" cy="-70" r="30" fill={leaf} />
        <circle cx="36" cy="-72" r="32" fill={leaf} />
        <path d="M-60 -70 a30 30 0 0 0 52 22 a46 46 0 0 0 54 -6 a32 32 0 0 0 22 -20 a40 40 0 0 1 -128 4z" fill={dark} opacity="0.35" />
        <circle cx="-14" cy="-112" r="12" fill="#fff" opacity="0.22" />
        {fruit && [[-24, -88], [18, -100], [30, -66], [-8, -66], [-40, -64], [6, -124]].map(([fx, fy], i) => (
          <g key={i}><circle cx={fx} cy={fy} r="7.5" fill={fruit} /><circle cx={fx - 2.5} cy={fy - 2.5} r="2.2" fill="#fff" opacity="0.6" /></g>
        ))}
      </g>
    </g>
  );
}

function Sun({ x, y, r, c, glow }: { x: number; y: number; r: number; c: string; glow: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2.6} fill={glow} opacity="0.35" className="sc-pulse" style={{ transformOrigin: `${x}px ${y}px` }} />
      <circle cx={x} cy={y} r={r * 1.6} fill={glow} opacity="0.45" />
      <circle cx={x} cy={y} r={r} fill={c} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#fff" opacity="0.35" />
    </g>
  );
}

function Stars({ pts, c = "#fff" }: { pts: [number, number, number][]; c?: string }) {
  return (
    <>
      {pts.map(([x, y, s], i) => (
        <path key={i} className="sc-twinkle" style={{ animationDelay: `${(i % 7) * 0.45}s`, transformOrigin: `${x}px ${y}px` }}
          d={`M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28}-${s * 0.72} ${s * 0.28}-${s * 0.28} ${s * 0.72}-${s * 0.28}-${s * 0.72}-${s * 0.72}-${s * 0.28} ${s * 0.72}-${s * 0.28}z`} fill={c} />
      ))}
    </>
  );
}

function Birds({ x, y, c = "#6b5a8a" }: { x: number; y: number; c?: string }) {
  return (
    <g className="sc-fly" fill="none" stroke={c} strokeWidth="3.5" strokeLinecap="round" opacity="0.55">
      <path d={`M${x} ${y} q10 -10 20 0 q10 -10 20 0`} />
      <path d={`M${x + 60} ${y - 24} q8 -8 16 0 q8 -8 16 0`} />
      <path d={`M${x + 34} ${y + 22} q7 -7 14 0 q7 -7 14 0`} />
    </g>
  );
}

function Flowers({ y, n, seed = 1 }: { y: number; n: number; seed?: number }) {
  const cols = ["#ff9ec4", "#ffd35c", "#ffffff", "#b9a8ff"];
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const x = ((i * 137 * seed) % W), yy = y + ((i * 53) % 60);
        return <g key={i}><circle cx={x} cy={yy} r="5" fill={cols[i % 4]} /><circle cx={x} cy={yy} r="2" fill="#ffb347" /></g>;
      })}
    </>
  );
}

const hill = (y: number, a: number, b: number, k = 0) =>
  `M0 ${y} C ${260 + k} ${y - a}, ${560 + k} ${y - a}, ${800} ${y - b} S ${1340 - k} ${y + a * 0.4}, ${W} ${y - a * 0.6} V${H} H0Z`;

function Sky({ id, stops }: { id: string; stops: string[] }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map((c, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
    </>
  );
}

const SCENES: ((id: string) => ReactNode)[] = [
  // 0 · A forest at dawn.
  (id) => (
    <>
      <Sky id={id} stops={["#ffd2c4", "#ffe6d6", "#fff4ea"]} />
      <Sun x={1240} y={300} r={78} c="#ffc46b" glow="#ffd9a0" />
      <Cloud x={300} y={170} s={1.1} /><Cloud x={980} y={120} s={0.8} o={0.8} slow />
      <Birds x={560} y={230} />
      <path d={hill(560, 120, 40, 60)} fill="#efc9d8" />
      {[120, 260, 420, 1080, 1250, 1420, 1540].map((x, i) => <Pine key={i} x={x} y={640 + (i % 2) * 14} h={220 + (i % 3) * 30} c="#c7b6e8" />)}
      <path d={hill(680, 70, 10, -40)} fill="#a9dcbc" />
      {[60, 200, 330, 1180, 1330, 1480].map((x, i) => <Pine key={i} x={x} y={760 + (i % 2) * 10} h={210 + (i % 3) * 26} c="#5fb38a" d="#2f7f5b" />)}
      <path d={hill(790, 50, -10, 30)} fill="#84cf9f" />
      <Flowers y={820} n={22} />
    </>
  ),
  // 1 · A sunny meadow.
  (id) => (
    <>
      <Sky id={id} stops={["#bfe1ff", "#dcefff", "#f3f9ff"]} />
      <Sun x={240} y={190} r={62} c="#ffd45c" glow="#fff0b0" />
      <Cloud x={620} y={150} s={1} /><Cloud x={1180} y={210} s={1.25} slow /><Cloud x={1450} y={110} s={0.7} o={0.85} />
      <Birds x={900} y={260} c="#5a6fa0" />
      <path d={hill(600, 90, 30, 80)} fill="#cdebc0" />
      <path d={hill(700, 80, 0, -60)} fill="#a8de96" />
      <RoundTree x={170} y={720} s={1.3} leaf="#6cc58a" dark="#2f8f5b" /><RoundTree x={1420} y={730} s={1.5} leaf="#6cc58a" dark="#2f8f5b" />
      <RoundTree x={1260} y={700} s={0.9} leaf="#8fd6a0" dark="#3a9a66" />
      <path d={hill(800, 50, -20, 20)} fill="#86d07e" />
      <Flowers y={815} n={30} seed={3} />
    </>
  ),
  // 2 · A cricket ground at sunset.
  (id) => (
    <>
      <Sky id={id} stops={["#ffc7a6", "#ffdcc0", "#fff0e2"]} />
      <Sun x={800} y={540} r={110} c="#ffb15c" glow="#ffd09a" />
      <Cloud x={260} y={160} s={1} o={0.85} /><Cloud x={1320} y={200} s={1.2} o={0.85} slow />
      {/* The stands, full of people. */}
      <path d={`M0 590 Q800 470 ${W} 590 V700 H0Z`} fill="#d7bfe6" />
      {Array.from({ length: 70 }).map((_, i) => {
        const x = 20 + i * 23, y = 590 - Math.sin((x / W) * Math.PI) * 112 + 26 + (i % 3) * 18;
        return <circle key={i} cx={x} cy={y} r="6" fill={["#ff8fab", "#7d6fea", "#ffd35c", "#5bb8e8", "#ffffff"][i % 5]} opacity="0.8" />;
      })}
      <rect x="140" y="420" width="10" height="190" fill="#b49ccf" /><rect x="100" y="400" width="90" height="34" rx="6" fill="#efe6ff" />
      <rect x="1450" y="420" width="10" height="190" fill="#b49ccf" /><rect x="1410" y="400" width="90" height="34" rx="6" fill="#efe6ff" />
      <ellipse cx="800" cy="900" rx="1100" ry="260" fill="#8fd27f" />
      <ellipse cx="800" cy="900" rx="900" ry="200" fill="#9fdc8d" />
      {Array.from({ length: 9 }).map((_, i) => <ellipse key={i} cx="800" cy="900" rx={900 - i * 90} ry={200 - i * 20} fill="none" stroke="#b4e6a3" strokeWidth="14" opacity="0.5" />)}
      <path d="M740 760 L860 760 L880 900 L720 900Z" fill="#ead9a6" />
      {[778, 800, 822].map((x) => <rect key={x} x={x - 3} y={722} width="6" height="46" rx="2" fill="#fff" />)}
      <rect x="772" y="718" width="56" height="5" rx="2" fill="#f2c26b" />
    </>
  ),
  // 3 · A village at twilight.
  (id) => (
    <>
      <Sky id={id} stops={["#cfc6ff", "#e2dcff", "#f6f0ff"]} />
      <Stars pts={[[180, 120, 9], [330, 220, 6], [520, 90, 7], [760, 170, 5], [960, 80, 8], [1120, 210, 6], [1380, 140, 9], [1500, 260, 5], [640, 280, 4], [250, 330, 5]]} />
      <g><circle cx="1260" cy="230" r="70" fill="#fff6d8" /><circle cx="1292" cy="208" r="62" fill="#e2dcff" /></g>
      <Cloud x={420} y={250} s={0.9} o={0.6} slow />
      <path d={hill(620, 100, 30, 50)} fill="#bdb2f0" />
      {[[120, 640], [300, 610], [1120, 600], [1300, 625], [1470, 650]].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 40} y={y - 60} width="80" height="60" rx="6" fill="#efe9ff" />
          <path d={`M${x - 52} ${y - 56} L${x} ${y - 102} L${x + 52} ${y - 56}Z`} fill="#8e7fe0" />
          <rect x={x - 26} y={y - 44} width="18" height="18" rx="3" fill="#ffd36b" className="sc-twinkle-soft" style={{ animationDelay: `${i * 0.7}s` }} />
          <rect x={x + 8} y={y - 44} width="18" height="18" rx="3" fill="#ffd36b" />
          <rect x={x - 9} y={y - 24} width="18" height="24" rx="3" fill="#b9a8ff" />
        </g>
      ))}
      <path d={hill(720, 70, 0, -30)} fill="#a79be8" />
      {[90, 230, 1240, 1400].map((x, i) => <Pine key={i} x={x} y={770} h={190 + (i % 2) * 30} c="#7f70d6" d="#5a4bb8" />)}
      <path d={hill(800, 40, -10, 20)} fill="#9488e0" />
    </>
  ),
  // 4 · An orchard.
  (id) => (
    <>
      <Sky id={id} stops={["#d9f3e4", "#ecfaf1", "#fbfff9"]} />
      <Sun x={1350} y={200} r={58} c="#ffd45c" glow="#fff0b0" />
      <Cloud x={380} y={140} s={0.9} /><Cloud x={900} y={200} s={1.1} slow o={0.9} />
      <path d={hill(610, 90, 20, 40)} fill="#c6ecc8" />
      {[200, 470, 1130, 1400].map((x, i) => <RoundTree key={i} x={x} y={640 + (i % 2) * 12} s={0.85} leaf="#9edaa8" dark="#4aa56c" fruit={i % 2 ? "#ffb347" : "#ffd35c"} />)}
      <path d={hill(720, 70, 0, -50)} fill="#9ad99a" />
      {[90, 330, 1260, 1520].map((x, i) => <RoundTree key={i} x={x} y={790} s={1.25} leaf="#6cc58a" dark="#2f8f5b" fruit={i % 2 ? "#ff9f43" : "#ffcf3a"} />)}
      <path d={hill(810, 40, -10, 10)} fill="#84cf86" />
      <Flowers y={830} n={18} seed={5} />
    </>
  ),
  // 5 · A magic sunrise.
  (id) => (
    <>
      <Sky id={id} stops={["#e6dcff", "#f6e8ff", "#fff1e4"]} />
      <g className="sc-spin" style={{ transformOrigin: "800px 760px" }} opacity="0.5">
        {Array.from({ length: 18 }).map((_, i) => (
          <path key={i} d="M800 760 L770 -200 L830 -200Z" fill={i % 2 ? "#ffe1b8" : "#f1d8ff"} transform={`rotate(${i * 20} 800 760)`} />
        ))}
      </g>
      <Sun x={800} y={760} r={150} c="#ffc978" glow="#ffe2b0" />
      <Stars pts={[[220, 160, 12], [420, 300, 8], [1180, 140, 11], [1380, 320, 8], [640, 120, 7], [980, 260, 6]]} c="#ffd35c" />
      <Cloud x={260} y={420} s={1} o={0.8} slow /><Cloud x={1340} y={380} s={1.1} o={0.8} />
      <path d={hill(760, 60, 10, 20)} fill="#d8c8f6" />
      <path d={hill(820, 40, -10, -30)} fill="#c3b0f0" />
    </>
  ),
];

/** The landscape for part `tone` (cycles through the six). */
export function Scenery({ tone = 0, id }: { tone?: number; id: string }) {
  return (
    <svg aria-hidden="true" className="absolute inset-0 w-full h-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
      {SCENES[((tone % SCENES.length) + SCENES.length) % SCENES.length](`sky${id}`)}
    </svg>
  );
}
