// Flat, hand-drawn pictures for the board, drawn as SVG so they stay sharp at any
// size. A visual names one with `icon` (instead of an emoji); the names are
// checked on the server too (ICONS in backend/app/services/board.py).
import type { CSSProperties, ReactNode } from "react";

const OL = "#352f6b"; // outline
const s = { stroke: OL, strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const ICONS: Record<string, ReactNode> = {
  robot: <>
    <line x1="32" y1="6" x2="32" y2="13" {...s} />
    <circle cx="32" cy="6" r="3.5" fill="#ffcf5c" {...s} />
    <rect x="12" y="13" width="40" height="30" rx="10" fill="#a79cf5" {...s} />
    <rect x="18" y="19" width="28" height="17" rx="7" fill="#eef0ff" {...s} />
    <circle cx="26" cy="27.5" r="3" fill={OL} /><circle cx="38" cy="27.5" r="3" fill={OL} />
    <path d="M28.5 32q3.5 2.5 7 0" fill="none" {...s} strokeWidth={2} />
    <rect x="7" y="23" width="5" height="10" rx="2.5" fill="#7d6fea" {...s} />
    <rect x="52" y="23" width="5" height="10" rx="2.5" fill="#7d6fea" {...s} />
    <rect x="19" y="45" width="26" height="13" rx="5" fill="#7d6fea" {...s} />
    <circle cx="32" cy="51.5" r="2.5" fill="#8fe3b8" />
  </>,
  examples: <>
    <rect x="14" y="10" width="34" height="26" rx="5" fill="#ffe2bf" {...s} transform="rotate(-8 31 23)" />
    <rect x="16" y="18" width="34" height="26" rx="5" fill="#d7f3e5" {...s} transform="rotate(5 33 31)" />
    <rect x="13" y="26" width="38" height="28" rx="5" fill="#fff" {...s} />
    <circle cx="25" cy="38" r="5" fill="#ffcf5c" {...s} strokeWidth={2} />
    <path d="M17 50l9-7 6 4 7-8 8 11z" fill="#8fd3b0" {...s} strokeWidth={2} />
  </>,
  search: <>
    <circle cx="27" cy="27" r="16" fill="#dff1ff" {...s} strokeWidth={3} />
    <path d="M19 22a9 9 0 0 1 9-6" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
    <line x1="39" y1="39" x2="54" y2="54" stroke={OL} strokeWidth={7} strokeLinecap="round" />
    <line x1="39" y1="39" x2="54" y2="54" stroke="#f08a5d" strokeWidth={3} strokeLinecap="round" />
  </>,
  idea: <>
    <path d="M32 7c-11 0-19 8-19 18 0 7 4 11 7 14 2 2 3 4 3 7h18c0-3 1-5 3-7 3-3 7-7 7-14 0-10-8-18-19-18z" fill="#ffd95c" {...s} />
    <path d="M22 22a10 10 0 0 1 8-8" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
    <rect x="23" y="46" width="18" height="6" rx="2" fill="#c9c6e8" {...s} />
    <rect x="25" y="52" width="14" height="5" rx="2.5" fill="#a9a5d6" {...s} />
    <path d="M28 46v-9l4 4 4-4v9" fill="none" {...s} strokeWidth={2} />
  </>,
  table: <>
    <rect x="8" y="12" width="48" height="40" rx="6" fill="#fff" {...s} />
    <path d="M8 18a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v6H8z" fill="#8f97f3" {...s} />
    <line x1="8" y1="34" x2="56" y2="34" {...s} strokeWidth={2} />
    <line x1="8" y1="43" x2="56" y2="43" {...s} strokeWidth={2} />
    <line x1="24" y1="24" x2="24" y2="52" {...s} strokeWidth={2} />
    <line x1="40" y1="24" x2="40" y2="52" {...s} strokeWidth={2} />
    <circle cx="48" cy="29" r="2.5" fill="#22c55e" /><circle cx="48" cy="38.5" r="2.5" fill="#ef4444" /><circle cx="48" cy="47.5" r="2.5" fill="#22c55e" />
  </>,
  sort: <>
    <circle cx="20" cy="12" r="6" fill="#a79cf5" {...s} />
    <rect x="38" y="6" width="12" height="12" rx="3" fill="#f6a56b" {...s} />
    <path d="M20 20v6M44 20v6" {...s} strokeDasharray="2 4" />
    <path d="M6 32h28l-4 24H10z" fill="#e4e0ff" {...s} />
    <path d="M30 32h28l-4 24H34z" fill="#ffe4d1" {...s} />
    <circle cx="20" cy="42" r="4.5" fill="#a79cf5" {...s} strokeWidth={2} />
    <rect x="40" y="38" width="8" height="8" rx="2" fill="#f6a56b" {...s} strokeWidth={2} />
  </>,
  chart: <>
    <path d="M10 8v46h46" fill="none" {...s} strokeWidth={3} />
    <rect x="16" y="38" width="8" height="16" rx="2" fill="#c9c1ff" {...s} strokeWidth={2} />
    <rect x="28" y="30" width="8" height="24" rx="2" fill="#a79cf5" {...s} strokeWidth={2} />
    <rect x="40" y="20" width="8" height="34" rx="2" fill="#7d6fea" {...s} strokeWidth={2} />
    <path d="M16 30l12-9 10 4 14-14" fill="none" stroke="#f08a5d" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M44 10h9v9" fill="none" stroke="#f08a5d" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  mango: <>
    <path d="M33 14c14 0 23 12 21 24-2 13-13 20-25 18C16 54 9 44 11 32c2-12 10-18 22-18z" fill="#ffc23d" {...s} />
    <path d="M40 22c6 3 9 9 8 15" fill="none" stroke="#fff3c4" strokeWidth={3} strokeLinecap="round" />
    <path d="M14 38c4 8 11 12 18 12" fill="none" stroke="#f59e0b" strokeWidth={3} strokeLinecap="round" />
    <path d="M32 14c0-4 1-6 3-8" fill="none" {...s} />
    <path d="M35 9c6-5 13-4 16-1-5 4-11 4-16 1z" fill="#57c785" {...s} strokeWidth={2} />
  </>,
  greenmango: <>
    <path d="M33 14c14 0 23 12 21 24-2 13-13 20-25 18C16 54 9 44 11 32c2-12 10-18 22-18z" fill="#8fd36b" {...s} />
    <path d="M40 22c6 3 9 9 8 15" fill="none" stroke="#dcf7c6" strokeWidth={3} strokeLinecap="round" />
    <path d="M32 14c0-4 1-6 3-8" fill="none" {...s} />
    <path d="M35 9c6-5 13-4 16-1-5 4-11 4-16 1z" fill="#3fae6a" {...s} strokeWidth={2} />
  </>,
  email: <>
    <rect x="8" y="16" width="48" height="34" rx="6" fill="#fff" {...s} />
    <path d="M10 19l22 17 22-17" fill="none" {...s} />
    <circle cx="50" cy="16" r="8" fill="#ef4444" {...s} />
    <path d="M50 12v5M50 20v.5" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
  </>,
  cricket: <>
    <rect x="30" y="4" width="10" height="38" rx="4" fill="#f6d39a" {...s} transform="rotate(35 35 23)" />
    <rect x="13" y="38" width="6" height="18" rx="3" fill="#c48a4a" {...s} transform="rotate(35 16 47)" />
    <circle cx="47" cy="46" r="9" fill="#ef4444" {...s} />
    <path d="M40 42q7 4 13 0M41 50q6 3 12-1" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
  </>,
  sinks: <>
    <path d="M6 22q6-4 13 0t13 0 13 0 13 0" fill="none" stroke="#5b9cf0" strokeWidth={3} strokeLinecap="round" />
    <rect x="6" y="24" width="52" height="34" rx="8" fill="#cfe6ff" />
    <path d="M32 26v20" {...s} strokeWidth={3} />
    <circle cx="32" cy="23" r="4" fill="none" {...s} strokeWidth={3} />
    <path d="M22 40q1 10 10 10t10-10" fill="none" {...s} strokeWidth={3} />
    <path d="M26 32h12" {...s} strokeWidth={3} />
    <path d="M32 50v6M28 56h8" stroke="#5b9cf0" strokeWidth={2} strokeLinecap="round" />
  </>,
  floats: <>
    <circle cx="32" cy="28" r="18" fill="#fff" {...s} strokeWidth={3} />
    <path d="M32 10a18 18 0 0 1 12.7 5.3L38 22a9 9 0 0 0-6-2.5z" fill="#ef4444" />
    <path d="M50 28a18 18 0 0 1-5.3 12.7L38 34a9 9 0 0 0 3-6z" fill="#ef4444" />
    <path d="M32 46a18 18 0 0 1-12.7-5.3L26 34a9 9 0 0 0 6 3z" fill="#ef4444" />
    <path d="M14 28a18 18 0 0 1 5.3-12.7L26 22a9 9 0 0 0-3 6z" fill="#ef4444" />
    <circle cx="32" cy="28" r="18" fill="none" {...s} strokeWidth={3} />
    <circle cx="32" cy="28" r="9" fill="#cfe6ff" {...s} strokeWidth={3} />
    <path d="M4 50q7-5 14 0t14 0 14 0 14 0" fill="none" stroke="#5b9cf0" strokeWidth={3} strokeLinecap="round" />
    <path d="M8 58q6-4 12 0t12 0 12 0 12 0" fill="none" stroke="#9cc6f7" strokeWidth={3} strokeLinecap="round" />
  </>,
  stone: <>
    <path d="M12 44c-3-10 4-22 15-25 9-3 20-1 25 7 5 7 3 17-4 21-9 5-28 6-36-3z" fill="#a3a8b8" {...s} />
    <path d="M22 28c4-3 9-4 13-3" fill="none" stroke="#dfe2ea" strokeWidth={3} strokeLinecap="round" />
    <circle cx="40" cy="38" r="2" fill="#7b8094" /><circle cx="26" cy="42" r="1.6" fill="#7b8094" />
  </>,
  leaf: <>
    <path d="M12 52C10 30 24 12 54 10c2 28-14 44-42 42z" fill="#6fcf7f" {...s} />
    <path d="M12 52C24 38 34 28 46 18" fill="none" {...s} />
    <path d="M26 39l-2-10M34 31l-1-9M30 35l9 1M38 27l8 1" fill="none" {...s} strokeWidth={2} />
  </>,
  coin: <>
    <ellipse cx="32" cy="36" rx="22" ry="20" fill="#e3a52b" {...s} />
    <ellipse cx="32" cy="32" rx="22" ry="20" fill="#ffd25c" {...s} />
    <ellipse cx="32" cy="32" rx="15" ry="13.5" fill="none" stroke="#e3a52b" strokeWidth={2.5} />
    <path d="M28 27l5-3v16M28 40h10" fill="none" stroke="#b07a12" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  duck: <>
    <path d="M10 38c0 12 10 18 24 18s22-6 22-16c0-5-3-8-7-8-5 0-6 4-12 4-9 0-11-4-18-4-5 0-9 1-9 6z" fill="#ffd43b" {...s} />
    <circle cx="40" cy="22" r="11" fill="#ffd43b" {...s} />
    <path d="M50 22l9 2-8 4" fill="#f08a2d" {...s} />
    <circle cx="42" cy="19" r="2.2" fill={OL} />
    <path d="M18 40q8 6 16 0" fill="none" stroke="#e8b400" strokeWidth={3} strokeLinecap="round" />
  </>,
  key: <>
    <circle cx="20" cy="32" r="12" fill="#ffc94d" {...s} />
    <circle cx="20" cy="32" r="4.5" fill="#fff" {...s} strokeWidth={2} />
    <path d="M31 30h25v6h-5v6h-6v-6h-4v4h-6v-4h-4z" fill="#ffc94d" {...s} />
  </>,
  ball: <>
    <circle cx="32" cy="32" r="22" fill="#fff" {...s} />
    <path d="M32 10a22 22 0 0 1 0 44" fill="#5b9cf0" />
    <path d="M10 32h44" stroke="#ef4444" strokeWidth={6} />
    <circle cx="32" cy="32" r="22" fill="none" {...s} />
    <path d="M18 20a16 16 0 0 1 8-5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
  </>,
  spoon: <>
    <ellipse cx="22" cy="20" rx="11" ry="14" fill="#e0a868" {...s} transform="rotate(-40 22 20)" />
    <ellipse cx="22" cy="20" rx="6" ry="8.5" fill="#c98a48" transform="rotate(-40 22 20)" />
    <path d="M29 28l24 24" stroke={OL} strokeWidth={9} strokeLinecap="round" />
    <path d="M29 28l24 24" stroke="#e0a868" strokeWidth={4.5} strokeLinecap="round" />
  </>,
  apple: <>
    <path d="M32 20c-6-5-20-4-21 11-1 12 7 24 14 24 3 0 5-2 7-2s4 2 7 2c7 0 15-12 14-24-1-15-15-16-21-11z" fill="#ef4444" {...s} />
    <path d="M18 30c0-4 2-7 5-8" fill="none" stroke="#ffb3b3" strokeWidth={3} strokeLinecap="round" />
    <path d="M32 20c0-5 1-9 4-12" fill="none" {...s} />
    <path d="M36 14c5-5 11-5 14-3-4 5-10 6-14 3z" fill="#57c785" {...s} strokeWidth={2} />
  </>,
  shapeline: <>
    <rect x="6" y="6" width="52" height="52" rx="10" fill="#f6f4ff" {...s} />
    <path d="M10 54L54 10" stroke={OL} strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" />
    <circle cx="18" cy="22" r="4" fill="#7d6fea" /><circle cx="26" cy="14" r="4" fill="#7d6fea" /><circle cx="14" cy="34" r="4" fill="#7d6fea" />
    <circle cx="46" cy="42" r="4" fill="#f08a5d" /><circle cx="38" cy="50" r="4" fill="#f08a5d" /><circle cx="50" cy="30" r="4" fill="#f08a5d" />
  </>,
  shapecut: <>
    <rect x="6" y="6" width="52" height="52" rx="10" fill="#f6f4ff" {...s} />
    <path d="M32 10v44" stroke={OL} strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" />
    <circle cx="18" cy="20" r="4" fill="#7d6fea" /><circle cx="22" cy="36" r="4" fill="#7d6fea" /><circle cx="14" cy="46" r="4" fill="#7d6fea" />
    <circle cx="44" cy="18" r="4" fill="#f08a5d" /><circle cx="48" cy="34" r="4" fill="#f08a5d" /><circle cx="42" cy="48" r="4" fill="#f08a5d" />
  </>,
  shapebox: <>
    <rect x="6" y="6" width="52" height="52" rx="10" fill="#f6f4ff" {...s} />
    <rect x="20" y="20" width="24" height="24" rx="3" fill="none" stroke={OL} strokeWidth={3} strokeDasharray="6 5" />
    <circle cx="28" cy="28" r="4" fill="#f08a5d" /><circle cx="36" cy="36" r="4" fill="#f08a5d" />
    <circle cx="12" cy="14" r="4" fill="#7d6fea" /><circle cx="52" cy="16" r="4" fill="#7d6fea" /><circle cx="14" cy="50" r="4" fill="#7d6fea" /><circle cx="50" cy="50" r="4" fill="#7d6fea" />
  </>,
  shapeloop: <>
    <rect x="6" y="6" width="52" height="52" rx="10" fill="#f6f4ff" {...s} />
    <ellipse cx="32" cy="32" rx="14" ry="12" fill="none" stroke={OL} strokeWidth={3} strokeDasharray="6 5" />
    <circle cx="28" cy="30" r="4" fill="#f08a5d" /><circle cx="37" cy="35" r="4" fill="#f08a5d" />
    <circle cx="12" cy="14" r="4" fill="#7d6fea" /><circle cx="52" cy="14" r="4" fill="#7d6fea" /><circle cx="12" cy="50" r="4" fill="#7d6fea" /><circle cx="50" cy="52" r="4" fill="#7d6fea" />
  </>,
  plant: <>
    <path d="M32 40V20" {...s} strokeWidth={3.5} stroke="#2f9e5b" />
    <path d="M32 30c-12 1-18-6-18-14 10 0 18 4 18 14z" fill="#6fcf7f" {...s} />
    <path d="M32 24c10 1 16-5 16-13-9 0-16 4-16 13z" fill="#8fe3a0" {...s} />
    <path d="M16 40h32l-4 18H20z" fill="#e8875b" {...s} />
    <rect x="13" y="37" width="38" height="7" rx="3" fill="#f6a56b" {...s} />
  </>,
  icecream: <>
    <path d="M20 32l12 26 12-26z" fill="#f6c27b" {...s} />
    <path d="M24 36l14 10M30 34l10 7M23 41l9 7" stroke="#d99a4a" strokeWidth={2} strokeLinecap="round" />
    <circle cx="32" cy="22" r="12" fill="#ffb3cf" {...s} />
    <circle cx="32" cy="9" r="4" fill="#ef4444" {...s} strokeWidth={2} />
    <path d="M26 17a6 6 0 0 1 5-3" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
  </>,
  battery: <>
    <rect x="16" y="10" width="32" height="48" rx="7" fill="#fff" {...s} />
    <rect x="26" y="5" width="12" height="6" rx="2" fill="#c9c6e8" {...s} />
    <rect x="21" y="36" width="22" height="17" rx="3" fill="#57c785" />
    <rect x="21" y="26" width="22" height="8" rx="3" fill="#57c785" opacity="0.35" />
    <path d="M34 15l-6 9h7l-5 9" fill="none" stroke="#f2b13a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  tea: <>
    <path d="M24 8q-4 5 0 9t0 9M33 6q-4 5 0 9t0 9" fill="none" stroke="#b9b4dc" strokeWidth={2.5} strokeLinecap="round" />
    <path d="M10 28h36v12c0 9-7 16-16 16h-4c-9 0-16-7-16-16z" fill="#f08a5d" {...s} />
    <path d="M46 32h4a6 6 0 0 1 0 12h-5" fill="none" {...s} strokeWidth={3} />
    <ellipse cx="28" cy="29" rx="17" ry="3" fill="#a5642f" />
    <path d="M16 40c1 6 5 9 10 10" fill="none" stroke="#ffc7a8" strokeWidth={3} strokeLinecap="round" />
  </>,
  wheel: <>
    <circle cx="32" cy="28" r="20" fill="none" {...s} strokeWidth={3} />
    <path d="M32 8v40M12 28h40M18 14l28 28M46 14L18 42" stroke="#b9b4dc" strokeWidth={2} />
    <circle cx="32" cy="28" r="4" fill="#7d6fea" {...s} strokeWidth={2} />
    {[[32, 8, "#ef4444"], [52, 28, "#ffcf5c"], [32, 48, "#57c785"], [12, 28, "#5b9cf0"]].map(([x, y, c]) => (
      <rect key={`${x}${y}`} x={(x as number) - 5} y={(y as number) - 4} width="10" height="8" rx="2.5" fill={c as string} {...s} strokeWidth={2} />
    ))}
    <path d="M24 46l-6 12M40 46l6 12M14 58h36" fill="none" {...s} strokeWidth={3} />
  </>,
  clipboard: <>
    <rect x="12" y="10" width="40" height="48" rx="6" fill="#ffe2bf" {...s} />
    <rect x="22" y="6" width="20" height="9" rx="3" fill="#a79cf5" {...s} />
    <path d="M20 26l3 3 5-6M20 37l3 3 5-6M20 48l3 3 5-6" fill="none" stroke="#22a565" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M32 27h12M32 38h12M32 49h12" {...s} strokeWidth={2.5} />
  </>,
  choose: <>
    <path d="M32 56V34M32 34L16 18M32 34l16-16" fill="none" stroke={OL} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 22V12h10" fill="none" stroke={OL} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M54 22V12H44" fill="none" stroke={OL} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="14" cy="44" r="8" fill="#a79cf5" {...s} />
    <rect x="43" y="37" width="14" height="14" rx="3" fill="#f6a56b" {...s} />
    <path d="M47 46l3-4 3 2" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
  </>,
  dots: <>
    <path d="M10 8v46h46" fill="none" {...s} strokeWidth={3} />
    {[[20, 42], [26, 34], [32, 38], [38, 26], [44, 22], [50, 14]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="4.5" fill="#7d6fea" stroke="#fff" strokeWidth={2} />
    ))}
  </>,
  draw: <>
    <path d="M8 54v-4h48" fill="none" {...s} strokeWidth={2.5} opacity="0.4" />
    <path d="M10 46q14-4 24-16" fill="none" stroke="#5B6EE8" strokeWidth={4} strokeLinecap="round" />
    <path d="M34 30l16-16 6 6-16 16-9 3z" fill="#ffcf5c" {...s} />
    <path d="M46 18l6 6" {...s} />
    <path d="M31 39l3-9 6 6z" fill="#f6d39a" {...s} strokeWidth={2} />
  </>,
  target: <>
    <circle cx="30" cy="34" r="22" fill="#fff" {...s} />
    <circle cx="30" cy="34" r="15" fill="#ef4444" {...s} strokeWidth={2} />
    <circle cx="30" cy="34" r="8" fill="#fff" {...s} strokeWidth={2} />
    <circle cx="30" cy="34" r="3" fill="#ef4444" />
    <path d="M30 34L52 12" stroke={OL} strokeWidth={3} strokeLinecap="round" />
    <path d="M48 8l2 6 6 2-6 3-5-4z" fill="#a79cf5" {...s} strokeWidth={2} />
  </>,
  spread: <>
    <path d="M6 32h52" stroke={OL} strokeWidth={3} strokeLinecap="round" />
    <path d="M12 26l-6 6 6 6M52 26l6 6-6 6" fill="none" stroke={OL} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="20" r="6" fill="#5b9cf0" {...s} strokeWidth={2} />
    <circle cx="32" cy="16" r="6" fill="#57c785" {...s} strokeWidth={2} />
    <circle cx="48" cy="20" r="6" fill="#f08a5d" {...s} strokeWidth={2} />
    <path d="M16 44v6M32 44v8M48 44v6" stroke={OL} strokeWidth={2.5} strokeLinecap="round" opacity="0.5" />
  </>,
  check: <>
    <circle cx="32" cy="32" r="24" fill="#57c785" {...s} />
    <path d="M21 33l8 8 15-17" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  cross: <>
    <circle cx="32" cy="32" r="24" fill="#ef6b6b" {...s} />
    <path d="M23 23l18 18M41 23L23 41" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
  </>,
  chat: <>
    <path d="M10 14h44a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H28l-12 10v-10h-6a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" fill="#a79cf5" {...s} />
    <circle cx="22" cy="29" r="3" fill="#fff" /><circle cx="32" cy="29" r="3" fill="#fff" /><circle cx="42" cy="29" r="3" fill="#fff" />
  </>,
  trophy: <>
    <path d="M20 8h24v14c0 9-5 16-12 16s-12-7-12-16z" fill="#ffcf3f" {...s} />
    <path d="M20 13h-8c0 9 4 13 9 13M44 13h8c0 9-4 13-9 13" fill="none" {...s} strokeWidth={3} />
    <path d="M26 14c0 6 1 10 4 13" fill="none" stroke="#fff3b0" strokeWidth={3} strokeLinecap="round" />
    <path d="M28 38h8v8h-8z" fill="#f2b13a" {...s} />
    <rect x="18" y="46" width="28" height="10" rx="3" fill="#a79cf5" {...s} />
  </>,
  question: <>
    <circle cx="32" cy="32" r="24" fill="#ffcf5c" {...s} />
    <path d="M24 25a8 8 0 1 1 12 7c-3 2-4 3-4 7" fill="none" stroke={OL} strokeWidth={4.5} strokeLinecap="round" />
    <circle cx="32" cy="46" r="3" fill={OL} />
  </>,
  basket: <>
    <path d="M8 26h48l-6 30H14z" fill="#e8b273" {...s} />
    <path d="M14 34h36M16 44h32M24 26l2 30M40 26l-2 30" stroke="#b97f3d" strokeWidth={2.2} />
    <path d="M18 26c0-12 28-12 28 0" fill="none" {...s} strokeWidth={3.5} />
    <rect x="6" y="22" width="52" height="7" rx="3.5" fill="#d99a4a" {...s} />
  </>,
  star: <>
    <path d="M32 6l7.6 15.6 17.2 2.4-12.4 12 3 17-15.4-8.2L16.6 53l3-17-12.4-12 17.2-2.4z" fill="#ffcf3f" {...s} />
    <path d="M27 22l3-6" stroke="#fff3b0" strokeWidth={3} strokeLinecap="round" />
  </>,
  book: <>
    <path d="M32 16c-6-5-16-6-24-4v38c8-2 18-1 24 4z" fill="#a79cf5" {...s} />
    <path d="M32 16c6-5 16-6 24-4v38c-8-2-18-1-24 4z" fill="#c9c1ff" {...s} />
    <path d="M14 22c5-1 9 0 13 2M14 30c5-1 9 0 13 2M37 24c4-2 8-3 13-2M37 32c4-2 8-3 13-2" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
  </>,
  clock: <>
    <circle cx="32" cy="34" r="22" fill="#fff" {...s} strokeWidth={3} />
    <circle cx="32" cy="34" r="17" fill="#e3efff" />
    <path d="M32 22v12l8 5" fill="none" stroke={OL} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 12l-6 6M50 12l6 6" stroke={OL} strokeWidth={3.5} strokeLinecap="round" />
  </>,
  rupee: <>
    <circle cx="32" cy="32" r="24" fill="#ffd25c" {...s} />
    <circle cx="32" cy="32" r="18" fill="none" stroke="#e3a52b" strokeWidth={2.5} />
    <path d="M24 22h16M24 29h16M27 22c10 0 10 14 0 14h-3l14 12" fill="none" stroke="#9a6a0c" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  sun: <>
    <path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6" stroke="#f2a33a" strokeWidth={4} strokeLinecap="round" />
    <circle cx="32" cy="32" r="14" fill="#ffcf3f" {...s} />
    <path d="M25 27a8 8 0 0 1 6-5" fill="none" stroke="#fff3b0" strokeWidth={3} strokeLinecap="round" />
  </>,
  cloud: <>
    <path d="M18 40a10 10 0 0 1 1-20 14 14 0 0 1 26 2 9 9 0 0 1 1 18z" fill="#e3efff" {...s} />
    <path d="M22 46l-3 7M32 46l-3 7M42 46l-3 7" stroke="#5b9cf0" strokeWidth={3.5} strokeLinecap="round" />
  </>,
  thermometer: <>
    <path d="M26 40V12a6 6 0 0 1 12 0v28a11 11 0 1 1-12 0z" fill="#fff" {...s} />
    <path d="M32 26v18" stroke="#ef4444" strokeWidth={5} strokeLinecap="round" />
    <circle cx="32" cy="49" r="6.5" fill="#ef4444" />
    <path d="M42 16h6M42 24h6M42 32h6" stroke={OL} strokeWidth={2.5} strokeLinecap="round" />
  </>,
  scale: <>
    <path d="M32 10v40M20 54h24" stroke={OL} strokeWidth={3.5} strokeLinecap="round" />
    <path d="M12 18h40" stroke={OL} strokeWidth={3.5} strokeLinecap="round" />
    <circle cx="32" cy="10" r="3.5" fill="#a79cf5" {...s} strokeWidth={2} />
    <path d="M12 18l-7 16h14zM52 18l-7 16h14z" fill="none" {...s} strokeWidth={2} />
    <path d="M4 34a8 5 0 0 0 16 0zM44 34a8 5 0 0 0 16 0z" fill="#ffcf5c" {...s} />
  </>,
  forest: <>
    <circle cx="50" cy="13" r="6" fill="#ffcf5c" {...s} strokeWidth={2} />
    <path d="M6 56h52" stroke={OL} strokeWidth={3} strokeLinecap="round" />
    <path d="M22 8l12 18h-6l9 13h-7l9 13H7l9-13H9l9-13h-6z" fill="#57c785" {...s} />
    <path d="M44 22l8 12h-4l7 10h-5l6 8H34l6-8h-5l7-10h-4z" fill="#8fe3a0" {...s} />
    <path d="M22 52v4M45 52v4" stroke="#8a5a3c" strokeWidth={4} strokeLinecap="round" />
  </>,
  deer: <>
    <path d="M42 14l-3-8M42 14l5-6M42 14l-6-3M50 14l3-8M50 14l-5-6M50 14l6-3" stroke="#8a5a3c" strokeWidth={2.5} strokeLinecap="round" />
    <path d="M14 30c0-5 5-8 12-8h12c4 0 6 3 6 7v9c0 4-3 6-7 6H22c-5 0-8-3-8-7z" fill="#d9965b" {...s} />
    <path d="M18 42v14M24 43v13M36 43v13M42 41v15" stroke={OL} strokeWidth={3.5} strokeLinecap="round" />
    <path d="M38 26l2-8c1-4 9-4 11 0l4 6c1 3-1 5-4 5h-4l-3 4z" fill="#d9965b" {...s} />
    <circle cx="47" cy="20" r="1.8" fill={OL} />
    <circle cx="22" cy="31" r="1.6" fill="#fff" /><circle cx="28" cy="29" r="1.6" fill="#fff" /><circle cx="32" cy="33" r="1.6" fill="#fff" />
    <path d="M14 28l-4-3" {...s} />
  </>,
  tiger: <>
    <circle cx="16" cy="16" r="7" fill="#f39a3d" {...s} /><circle cx="48" cy="16" r="7" fill="#f39a3d" {...s} />
    <circle cx="32" cy="34" r="22" fill="#f39a3d" {...s} />
    <path d="M32 12v8M24 14l3 6M40 14l-3 6M10 32h7M10 40h6M54 32h-7M54 40h-6" stroke={OL} strokeWidth={3} strokeLinecap="round" />
    <ellipse cx="32" cy="44" rx="12" ry="9" fill="#fff" {...s} strokeWidth={2} />
    <circle cx="24" cy="31" r="3" fill={OL} /><circle cx="40" cy="31" r="3" fill={OL} />
    <path d="M28 39h8l-4 4z" fill={OL} />
    <path d="M32 43v3M27 47q5 3 10 0" fill="none" {...s} strokeWidth={2} />
  </>,
  leopard: <>
    <circle cx="16" cy="16" r="7" fill="#f6c95c" {...s} /><circle cx="48" cy="16" r="7" fill="#f6c95c" {...s} />
    <circle cx="32" cy="34" r="22" fill="#f6c95c" {...s} />
    <circle cx="22" cy="20" r="2.4" fill="#8a5a3c" /><circle cx="32" cy="17" r="2.4" fill="#8a5a3c" /><circle cx="42" cy="20" r="2.4" fill="#8a5a3c" />
    <circle cx="15" cy="34" r="2.4" fill="#8a5a3c" /><circle cx="49" cy="34" r="2.4" fill="#8a5a3c" /><circle cx="17" cy="44" r="2" fill="#8a5a3c" /><circle cx="47" cy="44" r="2" fill="#8a5a3c" />
    <ellipse cx="32" cy="44" rx="12" ry="9" fill="#fff" {...s} strokeWidth={2} />
    <circle cx="24" cy="31" r="3" fill={OL} /><circle cx="40" cy="31" r="3" fill={OL} />
    <path d="M28 39h8l-4 4z" fill={OL} />
    <path d="M32 43v3M27 47q5 3 10 0" fill="none" {...s} strokeWidth={2} />
  </>,
  wind: <>
    <path d="M6 22h30a7 7 0 1 0-7-7" fill="none" stroke="#5b9cf0" strokeWidth={4} strokeLinecap="round" />
    <path d="M6 34h42a7 7 0 1 1-7 7" fill="none" stroke="#7d6fea" strokeWidth={4} strokeLinecap="round" />
    <path d="M12 46h18" stroke="#5b9cf0" strokeWidth={4} strokeLinecap="round" />
    <path d="M48 16c4-1 7 1 8 4-4 1-7-1-8-4z" fill="#8fe3a0" {...s} strokeWidth={2} />
  </>,
  bird: <>
    <path d="M8 44c2 9 12 13 24 13s22-4 24-13z" fill="#c98b55" {...s} />
    <path d="M12 47l8 4M24 49l8 3M40 48l-8 4M52 46l-8 5" stroke="#8a5a3c" strokeWidth={2} strokeLinecap="round" />
    <path d="M18 40c0-12 8-20 18-20s15 6 15 13c0 5-3 9-8 11H24c-4 0-6-1-6-4z" fill="#5b9cf0" {...s} />
    <path d="M24 38c4-6 12-7 16-3-4 4-10 6-16 3z" fill="#9cc7ff" {...s} strokeWidth={2} />
    <path d="M50 28l9 3-9 3z" fill="#f6a23d" {...s} strokeWidth={2} />
    <circle cx="43" cy="28" r="2.2" fill={OL} />
  </>,
  monkey: <>
    <circle cx="12" cy="30" r="7" fill="#b07445" {...s} /><circle cx="52" cy="30" r="7" fill="#b07445" {...s} />
    <circle cx="12" cy="30" r="3" fill="#f2c79a" /><circle cx="52" cy="30" r="3" fill="#f2c79a" />
    <circle cx="32" cy="30" r="20" fill="#b07445" {...s} />
    <path d="M32 22c-5-6-15-4-15 4 0 3 1 5 3 7-2 3-2 6-1 9 2 6 8 9 13 9s11-3 13-9c1-3 1-6-1-9 2-2 3-4 3-7 0-8-10-10-15-4z" fill="#f2c79a" {...s} strokeWidth={2} />
    <circle cx="26" cy="29" r="2.6" fill={OL} /><circle cx="38" cy="29" r="2.6" fill={OL} />
    <circle cx="29.5" cy="38" r="1.2" fill={OL} /><circle cx="34.5" cy="38" r="1.2" fill={OL} />
    <path d="M26 43q6 4 12 0" fill="none" {...s} strokeWidth={2} />
  </>,
  rabbit: <>
    <path d="M22 26c-4-8-5-18-1-20s8 8 9 18M42 26c4-8 5-18 1-20s-8 8-9 18" fill="#fff" {...s} />
    <path d="M23 22c-2-5-2-10 0-11M41 22c2-5 2-10 0-11" stroke="#ffb3cf" strokeWidth={3} strokeLinecap="round" />
    <ellipse cx="32" cy="40" rx="18" ry="16" fill="#fff" {...s} />
    <circle cx="25" cy="37" r="2.6" fill={OL} /><circle cx="39" cy="37" r="2.6" fill={OL} />
    <path d="M30 43h4l-2 2z" fill="#ff8fb3" {...s} strokeWidth={1.5} />
    <path d="M32 45v3M28 49q4 2 8 0" fill="none" {...s} strokeWidth={2} />
    <circle cx="21" cy="45" r="3" fill="#ffd1e1" /><circle cx="43" cy="45" r="3" fill="#ffd1e1" />
  </>,
  snake: <>
    <path d="M12 52c-6 0-6-10 2-10h30c10 0 10-14 0-14H22c-10 0-10-16 2-16h16" fill="none" stroke={OL} strokeWidth={11} strokeLinecap="round" />
    <path d="M12 52c-6 0-6-10 2-10h30c10 0 10-14 0-14H22c-10 0-10-16 2-16h16" fill="none" stroke="#57c785" strokeWidth={6} strokeLinecap="round" />
    <path d="M18 47h4M30 47h4M44 34h4M26 22h4" stroke="#2f9e5b" strokeWidth={2.5} strokeLinecap="round" />
    <ellipse cx="46" cy="12" rx="9" ry="7" fill="#57c785" {...s} />
    <circle cx="48" cy="10" r="1.8" fill={OL} />
    <path d="M55 13l5 1-3 2 3 2-5-1" fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  peacock: <>
    <path d="M32 46C14 46 4 34 6 20c8 2 14 8 16 14C20 22 24 10 32 6c8 4 12 16 10 28 2-6 8-12 16-14 2 14-8 26-26 26z" fill="#57c785" {...s} />
    <circle cx="16" cy="28" r="3.5" fill="#5b9cf0" {...s} strokeWidth={1.5} /><circle cx="32" cy="18" r="3.5" fill="#5b9cf0" {...s} strokeWidth={1.5} />
    <circle cx="48" cy="28" r="3.5" fill="#5b9cf0" {...s} strokeWidth={1.5} /><circle cx="24" cy="38" r="3" fill="#5b9cf0" {...s} strokeWidth={1.5} /><circle cx="40" cy="38" r="3" fill="#5b9cf0" {...s} strokeWidth={1.5} />
    <path d="M27 58c0-8 0-16 2-22 1-4 6-4 7 0 2 6 2 14 1 22z" fill="#2f6fe0" {...s} />
    <circle cx="32" cy="30" r="5" fill="#2f6fe0" {...s} />
    <path d="M32 25l-2-5M32 25l2-5" stroke={OL} strokeWidth={1.8} strokeLinecap="round" />
    <path d="M36 30l4 1-4 1" fill="#f6a23d" {...s} strokeWidth={1.5} />
  </>,
  eye: <>
    <path d="M4 32c8-12 17-18 28-18s20 6 28 18c-8 12-17 18-28 18S12 44 4 32z" fill="#fff" {...s} />
    <circle cx="32" cy="32" r="11" fill="#5b9cf0" {...s} />
    <circle cx="32" cy="32" r="5" fill={OL} />
    <circle cx="35" cy="28" r="2.5" fill="#fff" />
  </>,
  heart: <>
    <path d="M32 54C16 42 7 34 7 22c0-8 6-13 13-13 5 0 9 3 12 7 3-4 7-7 12-7 7 0 13 5 13 13 0 12-9 20-25 32z" fill="#ff6b81" {...s} />
    <path d="M16 20a6 6 0 0 1 5-5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
  </>,
  friends: <>
    <path d="M6 58c0-10 6-15 14-15s14 5 14 15z" fill="#a79cf5" {...s} />
    <path d="M30 58c0-10 6-15 14-15s14 5 14 15z" fill="#f6a56b" {...s} />
    <circle cx="20" cy="30" r="10" fill="#f2c79a" {...s} /><circle cx="44" cy="30" r="10" fill="#e0a878" {...s} />
    <path d="M10 28c0-8 5-12 10-12s10 4 10 10c-6 0-12-2-14-6-2 4-4 6-6 8z" fill={OL} />
    <path d="M34 27c1-7 5-11 10-11s9 4 10 11c-4-1-8-4-10-7-2 3-6 6-10 7z" fill="#8a5a3c" {...s} strokeWidth={2} />
    <circle cx="17" cy="31" r="1.6" fill={OL} /><circle cx="23" cy="31" r="1.6" fill={OL} />
    <circle cx="41" cy="31" r="1.6" fill={OL} /><circle cx="47" cy="31" r="1.6" fill={OL} />
  </>,
  danger: <>
    <path d="M32 7L59 54H5z" fill="#ffcf5c" {...s} strokeWidth={3} />
    <path d="M32 22v17" stroke={OL} strokeWidth={5} strokeLinecap="round" />
    <circle cx="32" cy="47" r="3.2" fill={OL} />
  </>,
  safe: <>
    <path d="M32 6l22 8v14c0 14-9 24-22 30C19 52 10 42 10 28V14z" fill="#8fe3b8" {...s} />
    <path d="M22 31l7 7 14-15" fill="none" stroke={OL} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  child: <>
    <path d="M14 60c0-10 8-16 18-16s18 6 18 16z" fill="#5b9cf0" {...s} />
    <circle cx="32" cy="28" r="15" fill="#e0a878" {...s} />
    <path d="M17 26c0-10 7-15 15-15s15 5 15 13c-6 0-13-3-16-8-3 5-8 9-14 10z" fill={OL} />
    <circle cx="26" cy="30" r="2" fill={OL} /><circle cx="38" cy="30" r="2" fill={OL} />
    <path d="M27 36q5 4 10 0" fill="none" {...s} strokeWidth={2} />
    <circle cx="22" cy="35" r="2.5" fill="#f7a8a0" /><circle cx="42" cy="35" r="2.5" fill="#f7a8a0" />
  </>,
  papaya: <>
    <path d="M32 6c12 0 18 12 18 26S44 58 32 58 14 46 14 32 20 6 32 6z" fill="#8fd36b" {...s} />
    <path d="M32 12c8 0 12 9 12 20s-4 20-12 20-12-9-12-20 4-20 12-20z" fill="#ff9a4d" {...s} strokeWidth={2} />
    <ellipse cx="32" cy="34" rx="5" ry="10" fill="#ffc48a" />
    <circle cx="30" cy="28" r="1.8" fill={OL} /><circle cx="34" cy="31" r="1.8" fill={OL} /><circle cx="30" cy="35" r="1.8" fill={OL} />
    <circle cx="34" cy="38" r="1.8" fill={OL} /><circle cx="31" cy="41" r="1.8" fill={OL} />
  </>,
  door: <>
    <path d="M6 58h52" stroke={OL} strokeWidth={3} strokeLinecap="round" />
    <path d="M14 58V14a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v44z" fill="#a79cf5" {...s} />
    <rect x="20" y="14" width="24" height="16" rx="4" fill="#c9c2ff" {...s} strokeWidth={2} />
    <rect x="20" y="36" width="24" height="16" rx="4" fill="#c9c2ff" {...s} strokeWidth={2} />
    <circle cx="44" cy="34" r="2.8" fill="#ffcf5c" {...s} strokeWidth={1.5} />
  </>,
  adjust: <>
    <path d="M10 16h44M10 32h44M10 48h44" stroke="#c9c6e8" strokeWidth={4} strokeLinecap="round" />
    <path d="M10 16h14M10 32h30M10 48h20" stroke="#7d6fea" strokeWidth={4} strokeLinecap="round" />
    <circle cx="24" cy="16" r="6" fill="#fff" {...s} />
    <circle cx="40" cy="32" r="6" fill="#fff" {...s} />
    <circle cx="30" cy="48" r="6" fill="#fff" {...s} />
  </>,
};

/** Every icon name the board can draw. */
export const ICON_NAMES = Object.keys(ICONS);

/** A named board picture (see ICONS); nothing if the name is unknown. */
export function BoardIcon({ name, size = 40, className = "", style }: { name?: string; size?: number; className?: string; style?: CSSProperties }) {
  const art = name ? ICONS[name] : undefined;
  if (!art) return null;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className={className}
      style={{ overflow: "visible", filter: "drop-shadow(0 6px 6px rgba(48,36,110,0.18))", ...style }}>
      {art}
    </svg>
  );
}

export const hasIcon = (name?: string) => !!name && name in ICONS;
