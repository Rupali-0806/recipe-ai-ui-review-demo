// Icon tiles for the junior look's interface (stats, badges, features): a
// solid tactile tile that sits on a darker lip, like a toy button. Lessons and
// experiments use the illustration set instead (ui/junior/illustrations).
// Pure CSS + SVG (no emoji, no images), crisp at any size, themed by tokens.
import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { useUiTheme } from "@/theme/UiTheme";

export type Tone = "primary" | "teal" | "sky" | "coral" | "mint" | "sun";
export const TONES: Tone[] = ["primary", "sky", "teal", "coral", "sun", "mint"];

/** A stable colour for an id, so each tile keeps its colour between visits. */
export function toneFor(id: string, palette: Tone[] = TONES): Tone {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

export function Icon3D({ icon: Glyph, tone = "primary", size = 72, className = "", style, round = false }: {
  icon: LucideIcon; tone?: Tone; size?: number; className?: string; style?: CSSProperties; round?: boolean;
}) {
  const kind = useUiTheme().kind;
  // Middle look: a flat colour tile, ink-outlined, with a hard offset shadow.
  if (kind === "middle") {
    return (
      <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
        style={{ width: size, height: size, borderRadius: round ? "9999px" : Math.max(8, size * 0.26), background: `rgb(var(--k-${tone}))`,
          border: "2px solid rgb(var(--m-line))", boxShadow: `${Math.max(2, Math.round(size * 0.05))}px ${Math.max(2, Math.round(size * 0.05))}px 0 rgb(var(--m-shadow))`, ...style }}>
        <Glyph style={{ width: size * 0.46, height: size * 0.46, color: tone === "sun" ? "#181426" : "#ffffff" }} strokeWidth={2.6} />
      </span>
    );
  }
  // Junior and senior looks: a soft tinted tile with the glyph in the tone's colour
  // (the same family as the lesson-card icons on the home pages).
  if (kind === "junior" || kind === "senior") {
    const ink = tone === "primary" || tone === "teal" ? `rgb(var(--k-${tone}))` : `rgb(var(--k-${tone}-ink, var(--k-${tone}-lip)))`;
    return (
      <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
        style={{ width: size, height: size, borderRadius: round ? "9999px" : Math.max(8, size * 0.26), background: `rgb(var(--k-${tone}-soft))`,
          boxShadow: `inset 0 0 0 1px rgb(var(--k-${tone}) / 0.18)`, ...style }}>
        <Glyph style={{ width: size * 0.46, height: size * 0.46, color: ink }} strokeWidth={2.1} />
      </span>
    );
  }
  // A solid, tactile tile: flat face, a darker lip it sits on, a crisp inner
  // edge highlight, and a bold white glyph. Deliberately no gloss or sparkles.
  const face = `rgb(var(--k-${tone}))`;
  const lip = `rgb(var(--k-${tone}-lip))`;
  const depth = Math.max(2, Math.round(size * 0.07));
  return (
    <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: size, height: size, borderRadius: round ? "9999px" : size * 0.3, background: face,
        boxShadow: `0 calc(${depth}px * var(--k-lip)) 0 ${lip}, inset 0 ${Math.max(1, depth / 2)}px 0 rgb(255 255 255 / 0.28)`,
        marginBottom: depth, ...style,
      }}>
      <Glyph style={{ width: size * 0.48, height: size * 0.48, color: tone === "sun" ? "#5a3b00" : "white" }} strokeWidth={2.5} />
    </span>
  );
}

// ── Hand-drawn decorations ───────────────────────────────────────────────────

export function StarDeco({ size = 36, className = "", style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id="kstar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2a8" /><stop offset="0.5" stopColor="#ffcf3d" /><stop offset="1" stopColor="#f2a100" /></linearGradient>
      </defs>
      <path d="M24 3l6.2 13.1 14.3 1.8-10.5 9.9 2.7 14.2L24 35l-12.7 7 2.7-14.2L3.5 17.9l14.3-1.8z" fill="#d48a00" transform="translate(0 2)" />
      <path d="M24 3l6.2 13.1 14.3 1.8-10.5 9.9 2.7 14.2L24 35l-12.7 7 2.7-14.2L3.5 17.9l14.3-1.8z" fill="url(#kstar)" />
      <path d="M17 17l6-11 2 9z" fill="#fff" opacity="0.55" />
    </svg>
  );
}

export function PlanetDeco({ size = 48, className = "", style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id="kplanet" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffd2b8" /><stop offset="0.55" stopColor="#ff8a65" /><stop offset="1" stopColor="#d4513a" /></radialGradient>
      </defs>
      <g transform="rotate(-18 32 34)"><path d="M3 34 A29 9 0 0 1 61 34" fill="none" stroke="#e8b84a" strokeWidth="4" strokeLinecap="round" /></g>
      <circle cx="32" cy="32" r="17" fill="url(#kplanet)" />
      <ellipse cx="25" cy="24" rx="6" ry="3.5" fill="#fff" opacity="0.45" transform="rotate(-30 25 24)" />
      <g transform="rotate(-18 32 34)"><path d="M3 34 A29 9 0 0 0 61 34" fill="none" stroke="#ffe08a" strokeWidth="4" strokeLinecap="round" /></g>
    </svg>
  );
}
