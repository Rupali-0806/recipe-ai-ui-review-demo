// MathLab colours: the same theme as the rest of the student side — the
// roadmap's frosted white glass over the pastel backdrop, the sign-in
// button's periwinkle blue (#5B6EE8), the CT card's violet (#7d6fea) and
// navy ink — with soft mint / blush / peach for right, wrong and "look here".
export const ML = {
  ink: "#1F2440",
  inkSoft: "rgba(31,36,64,0.6)",

  /** Card and panel surfaces — frosted white glass. */
  surface: "rgba(255,255,255,0.72)",
  surfaceSolid: "#ffffff",
  border: "rgba(31,36,64,0.08)",

  /** Periwinkle: accent, active box, primary buttons. */
  blue: "#5B6EE8",
  blueDeep: "#4555d6",
  blueSoft: "#e9ecfd",
  blueLine: "rgba(91,110,232,0.42)",
  gradient: "linear-gradient(90deg, #97A2F0 0%, #5B6EE8 100%)",
  gradientViolet: "linear-gradient(135deg, #a79cf5 0%, #7d6fea 55%, #5B6EE8 100%)",

  /** Violet: operation boxes and chips. */
  lavender: "#efebfe",
  lavenderDeep: "#7d6fea",

  /** Mint: correct. */
  mint: "#dcfce7",
  mintDeep: "#15803d",

  /** Blush: not right yet. */
  blush: "#fee2e2",
  blushDeep: "#b91c1c",

  /** Peach: the chip the guide is pointing at. */
  peach: "#fdeee3",
  peachDeep: "#e8833a",

  /** Chart series, in order. */
  series: ["#5B6EE8", "#7d6fea", "#f2a0a8", "#7fbfb6"],
} as const;
