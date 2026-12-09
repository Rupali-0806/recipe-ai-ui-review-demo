// The pastel abstract background, drawn as real vector shapes (soft gradient
// blobs, thin ring outlines and dot grids) instead of a bitmap. It scales to
// any screen without blurring and weighs a few KB. Coordinates live in the
// original artwork's 1677x938 space and the SVG "slices" to cover its box,
// like object-cover did for the image.
//
// `animated` lets the blobs drift very slowly (see .art-float-* in index.css);
// reduced-motion users get no animation.
import { useId } from "react";

function Dots({ x, y, cols, rows, gap = 22, fill }: { x: number; y: number; cols: number; rows: number; gap?: number; fill: string }) {
  const dots = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) dots.push(<circle key={`${r}-${c}`} cx={x + c * gap} cy={y + r * gap} r={2} fill={fill} />);
  return <g>{dots}</g>;
}

export function PastelArt({ animated = false }: { animated?: boolean }) {
  const id = useId().replace(/:/g, "");
  const g = (n: string) => `url(#${id}-${n})`;
  const f = (n: string) => (animated ? `art-float-${n}` : undefined);

  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1677 938" preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-base`} cx="50%" cy="42%" r="75%">
          <stop offset="0" stopColor="#f9f8f9" /><stop offset="1" stopColor="#f1eff2" />
        </radialGradient>
        <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9d0fb" /><stop offset="1" stopColor="#5b8fe8" /></linearGradient>
        <linearGradient id={`${id}-blue2`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8fb6f7" /><stop offset="1" stopColor="#adcbfc" /></linearGradient>
        <linearGradient id={`${id}-blueR`} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5f90e6" /><stop offset="1" stopColor="#b4c9f6" /></linearGradient>
        <linearGradient id={`${id}-pink`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbc4c4" /><stop offset="1" stopColor="#dcc8ee" /></linearGradient>
        <linearGradient id={`${id}-pink2`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbc3c8" /><stop offset="1" stopColor="#d9c4ec" /></linearGradient>
        <radialGradient id={`${id}-coral`} cx="75%" cy="20%" r="80%"><stop offset="0" stopColor="#fb8f8f" /><stop offset="1" stopColor="#fbd3d3" /></radialGradient>
        <linearGradient id={`${id}-mint`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4e2d8" /><stop offset="1" stopColor="#a4d0c3" /></linearGradient>
        <linearGradient id={`${id}-mintTop`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d9e8e4" /><stop offset="1" stopColor="#cfe1de" /></linearGradient>
        <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${id}-softer`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>

      <rect width="1677" height="938" fill={g("base")} />

      {/* Far-right and top-right masses */}
      <g className={f("a")} filter={`url(#${id}-soft)`}>
        <path d="M1100,190 C1090,80 1200,0 1330,0 L1530,0 C1600,0 1677,60 1677,150 C1620,200 1500,230 1400,255 C1300,360 1115,330 1100,190Z" fill={g("mintTop")} opacity="0.92" />
        <path d="M1530,0 L1677,0 L1677,150 C1600,140 1540,80 1530,0Z" fill="#b5c8f7" />
        <path d="M968,0 A100,100 0 0 0 1168,0 Z" fill="#7fb0fb" />
        <path d="M1315,360 C1350,290 1460,250 1560,230 C1600,222 1650,200 1677,145 L1677,440 C1560,420 1400,470 1315,360Z" fill={g("blueR")} />
        <path d="M1296,420 C1290,360 1340,345 1385,352 C1440,365 1470,420 1450,480 C1400,520 1310,500 1296,420Z" fill="#efe4df" opacity="0.8" />
      </g>

      {/* Right side, lower */}
      <g className={f("b")} filter={`url(#${id}-soft)`}>
        <path d="M1440,440 C1480,400 1560,370 1610,368 C1650,372 1677,390 1677,420 L1677,590 C1600,570 1500,530 1440,440Z" fill={g("pink2")} />
        <path d="M1130,700 C1200,600 1300,520 1400,480 C1470,460 1580,540 1677,620 L1677,700 C1500,640 1330,760 1250,840 C1190,860 1120,780 1130,700Z" fill="#b3bff0" opacity="0.6" />
        <path d="M1560,938 L1677,938 L1677,480 C1600,500 1540,600 1500,700 C1480,760 1500,860 1560,938Z" fill={g("mint")} />
        <path d="M1220,880 C1260,720 1400,600 1480,600 C1580,600 1650,660 1677,720 L1677,938 L1300,938Z" fill="#e3ede9" opacity="0.88" />
        <path d="M1430,938 C1470,830 1580,770 1677,760 L1677,938Z" fill="#ddd8f5" />
      </g>

      {/* Bottom centre */}
      <g className={f("c")} filter={`url(#${id}-soft)`}>
        <path d="M800,880 C900,700 1030,500 1140,505 C1230,510 1330,600 1400,700 L1300,820 C1180,780 1000,840 800,938Z" fill="#efdcc9" opacity="0.85" />
        <path d="M810,880 C830,740 940,665 1060,668 C1180,672 1260,740 1300,840 L1310,938 L800,938 Z" fill={g("pink2")} />
        <path d="M380,938 C390,830 500,720 630,740 C700,755 760,820 800,870 L830,938 Z" fill={g("mint")} opacity="0.85" />
        <path d="M470,938 C500,890 600,880 700,885 C780,890 850,920 880,938Z" fill="#c7c9ec" />
      </g>

      {/* Left side */}
      <g className={f("d")} filter={`url(#${id}-soft)`}>
        <path d="M0,760 C20,700 100,680 200,690 C300,700 420,760 450,860 L470,938 L0,938 Z" fill={g("pink")} />
        <path d="M135,520 C140,470 220,500 300,520 C340,540 340,600 320,650 C300,740 200,830 150,800 C100,740 130,600 135,520Z" fill="#f5e1ea" opacity="0.7" />
        <path d="M132,360 C150,420 200,450 260,480 L330,520 C300,560 250,600 190,590 C150,580 130,540 132,500 Z" fill={g("mint")} />
        <path d="M0,40 C40,20 90,25 110,65 C150,140 230,170 290,210 C335,245 335,300 332,360 C320,420 250,400 200,345 C170,330 150,345 135,360 L132,560 C100,610 40,600 0,560 Z" fill={g("blue")} />
        <path d="M330,540 C380,500 480,540 560,590 C640,640 650,720 600,790 C560,850 480,870 430,830 C360,780 325,660 330,540 Z" fill={g("blue2")} />
        <circle cx="245" cy="75" r="110" fill={g("coral")} opacity="0.9" />
      </g>

      {/* A soft wash so the centre stays calm */}
      <ellipse cx="840" cy="420" rx="520" ry="330" fill="#f8f7f8" opacity="0.55" filter={`url(#${id}-softer)`} />

      {/* Fine line work */}
      <g fill="none" strokeWidth="1.3">
        <circle cx="245" cy="75" r="110" stroke="#fff" opacity="0.85" />
        <path d="M478,60 A36,36 0 0 1 548,70 A36,36 0 0 1 512,102" stroke="#f08a8a" />
        <circle cx="372" cy="375" r="160" stroke="#fff" opacity="0.85" />
        <circle cx="1080" cy="663" r="113" stroke="#fff" opacity="0.9" />
        <circle cx="1042" cy="-30" r="130" stroke="#4a72d8" />
        <circle cx="1400" cy="-70" r="330" stroke="#4a72d8" opacity="0.9" />
        <path d="M552,622 A150,150 0 0 1 698,742" stroke="#5b7fdc" />
        <path d="M1130,280 L1130,400" stroke="#8a96c8" />
      </g>
      <circle cx="1130" cy="410" r="15" fill="#b3b6dc" />

      {/* Dot grids */}
      <Dots x={427} y={72} cols={5} rows={5} fill="#7a7480" />
      <Dots x={529} y={525} cols={5} rows={5} fill="#7a7480" />
      <Dots x={837} y={810} cols={6} rows={6} fill="#c98f9c" />
      <Dots x={1567} y={228} cols={6} rows={6} fill="#ffffff" />
    </svg>
  );
}
