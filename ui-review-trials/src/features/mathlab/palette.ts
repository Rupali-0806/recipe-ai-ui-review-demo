import { BRAND } from "@/theme/brand";

// MathLab colours. Every value is a CSS variable (defined in
// theme/mathlab.css), so MathLab follows whichever student look is on screen:
// the original periwinkle-on-glass design by default, and the junior look's
// tokens — including its night mode — when that look is active.
//
// Charts are lesson content drawn with SVG attributes (where CSS variables
// don't apply), so they use the fixed colours in ML_FIXED and always sit on a
// white panel.
export const ML = {
  ink: "var(--ml-ink)",
  inkSoft: "var(--ml-ink-soft)",

  /** Card and panel surfaces. */
  surface: "var(--ml-surface)",
  surfaceSolid: "var(--ml-surface-solid)",
  border: "var(--ml-border)",
  /** Panels and step cards: normal and highlighted. */
  panel: "var(--ml-panel)",
  panelStrong: "var(--ml-panel-strong)",
  /** An empty box waiting for a chip. */
  slotEmpty: "var(--ml-slot-empty)",
  /** The chips in the tray. */
  chipValue: "var(--ml-chip-value)",
  chipOp: "var(--ml-chip-op)",

  /** Accent: active box, primary buttons. */
  blue: "var(--ml-blue)",
  blueDeep: "var(--ml-blue-deep)",
  blueSoft: "var(--ml-blue-soft)",
  blueLine: "var(--ml-blue-line)",
  gradient: "var(--ml-gradient)",
  gradientViolet: "var(--ml-gradient-violet)",

  /** Operation boxes and chips. */
  lavender: "var(--ml-lavender)",
  lavenderDeep: "var(--ml-lavender-deep)",

  /** Correct. */
  mint: "var(--ml-mint)",
  mintDeep: "var(--ml-mint-deep)",

  /** Not right yet. */
  blush: "var(--ml-blush)",
  blushDeep: "var(--ml-blush-deep)",

  /** The chip the guide is pointing at. */
  peach: "var(--ml-peach)",
  peachDeep: "var(--ml-peach-deep)",

  /** Chart series, in order (fixed: charts are SVG content). */
  series: ["#5B6EE8", "#7d6fea", "#f2a0a8", "#7fbfb6"],
} as const;

/** Fixed colours for SVG chart content, which always sits on a white panel. */
export const ML_FIXED = {
  ink: "#1f1c4a", muted: "#5f5b85", grid: "#ebe8f6", axis: "#3d3868",
  /** Series colours, the same as the lesson player's charts (violet, amber, mint, coral). */
  get series() { return [BRAND.brand, BRAND.brandPair, "#22be84", "#ff6b6b"] as const; },
};

/** A palette colour at a given opacity (0–100), e.g. alpha(ML.blue, 20). Works with CSS variables. */
export const alpha = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

/** A soft shadow tint at a given opacity (0–1). */
export const shade = (a: number) => `rgb(var(--ml-shadow) / ${a})`;
