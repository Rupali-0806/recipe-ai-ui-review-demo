// The Rai logo, rebuilt as a crisp vector instead of the old generated image.
//   "R"  — the logo's own Didone R with its split stem, traced once from the
//          master artwork (public/logos/rai-mark.png) into a vector path,
//   "ai" — Playfair Display Bold Italic in Rai blue, with a dotless i,
//   the dot — the big black ball over the i; it can keep dropping onto the i
//          (see .logo-dot in index.css),
//   "Recipe AI" — Jost, widely tracked, in deep navy.
// Everything sits on the original artwork's coordinates (640 × 372 for "Rai"),
// so proportions match it exactly. Sharp at any size, light or dark.
import type { CSSProperties } from "react";

/** The "ai" of the logo is the app's primary colour (public/brand.js), so the logo always matches the app. */
export const RAI_BLUE = "#4B5CF7";

/** The R, in the 640 × 372 "Rai" space. Even-odd fill keeps the stem split and the bowl open. */
const R_PATH = "M2.2 1.2L2.0 1.8L2.0 15.0L2.2 15.5L2.8 15.8L12.2 15.8L13.5 16.8L20.2 16.8L21.5 17.8L24.2 17.8L27.5 19.8L29.2 19.8L32.2 21.5L37.2 26.5L41.0 33.5L41.0 336.2L40.0 337.5L40.0 339.2L38.2 341.2L37.2 343.2L34.2 346.2L28.2 350.0L26.5 350.0L25.2 351.0L23.5 351.0L22.2 352.0L20.5 352.0L19.2 353.0L15.5 353.0L14.2 354.0L2.5 354.0L1.0 355.5L1.0 361.0L0.5 361.8L0.0 361.8L0.0 368.0L1.5 368.8L178.0 368.8L178.5 368.5L178.8 368.0L178.8 355.5L177.2 354.0L161.5 354.0L160.2 353.0L154.5 353.0L153.2 352.0L151.5 352.0L150.2 351.0L148.5 351.0L141.5 347.2L135.5 341.2L132.8 336.2L132.8 317.5L131.8 316.2L131.8 200.8L132.8 199.8L163.2 199.8L166.2 201.5L168.0 203.5L168.2 204.5L170.0 206.5L172.2 211.5L174.0 213.5L180.2 226.5L182.0 228.5L187.2 239.5L189.0 241.5L193.2 250.5L195.0 252.5L202.2 267.5L204.0 269.5L211.2 284.5L213.0 286.5L220.2 301.5L222.0 303.5L232.2 324.5L234.0 326.5L246.2 351.5L248.0 353.5L254.2 366.5L255.5 367.8L358.0 367.8L358.5 367.5L358.8 367.0L358.8 355.8L358.5 355.2L358.0 355.0L352.5 355.0L351.2 354.0L348.5 354.0L347.2 353.0L345.5 353.0L344.2 352.0L342.5 352.0L338.5 350.0L336.5 348.2L334.5 347.2L332.5 345.2L330.5 344.2L326.5 340.2L325.5 338.2L321.8 334.2L321.5 333.2L319.8 331.2L317.5 326.2L315.8 324.2L312.5 317.2L310.8 315.2L306.5 306.2L304.8 304.2L297.5 289.2L295.8 287.2L292.5 280.2L290.8 278.2L286.5 269.2L284.8 267.2L282.5 262.2L280.8 260.2L277.5 253.2L275.8 251.2L275.5 250.2L271.8 245.2L270.5 242.2L268.8 240.2L268.5 239.2L266.8 237.2L266.5 236.2L264.5 234.2L263.5 232.2L260.8 229.2L260.5 228.2L245.5 213.2L244.5 213.0L241.5 210.2L240.5 210.0L238.5 208.2L235.5 207.0L233.5 205.2L222.5 200.0L221.2 199.0L219.5 199.0L216.2 197.0L214.5 197.0L213.0 196.0L211.5 196.0L210.2 194.8L210.8 193.8L218.2 193.8L219.5 192.8L223.2 192.8L224.5 191.8L228.2 191.8L229.5 190.8L232.2 190.8L233.5 189.8L237.2 189.8L238.5 188.8L240.2 188.8L241.5 187.8L244.2 187.8L245.5 186.8L247.2 186.8L248.5 185.8L250.2 185.8L251.5 184.8L253.2 184.8L256.5 182.8L258.2 182.8L261.5 180.8L263.2 180.8L264.5 179.8L275.5 174.5L277.5 172.8L278.5 172.5L280.5 170.8L281.5 170.5L283.5 168.8L284.5 168.5L286.5 166.8L287.5 166.5L290.5 163.8L291.5 163.5L303.5 151.5L303.8 150.5L306.5 147.5L306.8 146.5L310.5 141.5L315.8 130.5L316.8 129.2L316.8 127.5L317.8 126.2L317.8 124.5L318.8 123.2L318.8 121.5L319.8 120.2L319.8 117.5L320.8 116.2L320.8 111.5L321.8 110.2L321.8 99.5L322.8 98.2L322.8 97.5L321.8 96.2L321.8 84.5L320.8 83.2L320.8 78.5L319.8 77.2L319.8 74.5L318.8 73.2L318.8 70.5L317.8 69.2L317.8 67.5L316.8 66.2L316.8 64.5L315.8 63.2L310.5 52.2L308.8 50.2L307.5 47.2L305.5 45.2L304.5 43.2L290.5 29.2L289.5 29.0L286.5 26.2L285.5 26.0L280.5 22.2L265.5 15.0L264.2 14.0L262.5 14.0L258.5 12.0L257.2 11.0L255.5 11.0L254.2 10.0L252.5 10.0L251.2 9.0L248.5 9.0L247.2 8.0L245.5 8.0L244.2 7.0L241.5 7.0L240.2 6.0L237.5 6.0L236.2 5.0L232.5 5.0L231.2 4.0L226.5 4.0L225.2 3.0L219.5 3.0L218.2 2.0L209.5 2.0L208.2 1.0L2.8 1.0ZM131.8 15.8L137.2 15.8L138.5 14.8L141.2 14.8L142.5 15.8L150.2 15.8L151.5 14.8L162.2 14.8L163.5 15.8L182.2 15.8L183.5 16.8L187.2 16.8L188.5 17.8L191.2 17.8L192.5 18.8L195.2 18.8L196.5 19.8L198.2 19.8L201.5 21.8L203.2 21.8L205.2 22.8L207.2 24.5L210.2 25.8L212.2 27.5L213.2 27.8L215.2 29.5L217.2 30.5L227.2 40.5L228.2 42.5L231.0 45.5L232.2 48.5L234.0 50.5L235.0 52.5L235.0 54.2L236.0 55.5L238.0 59.5L238.0 61.2L239.0 62.5L239.0 64.2L240.0 65.5L240.0 68.2L241.0 69.5L241.0 73.2L242.0 74.5L242.0 81.2L243.0 82.5L243.0 109.2L242.0 110.5L242.0 117.2L241.0 118.5L241.0 122.2L240.0 123.5L240.0 126.2L239.0 127.5L239.0 130.2L238.0 131.5L238.0 133.2L237.0 134.5L237.0 136.2L231.0 148.2L229.2 150.2L229.0 151.2L226.2 154.2L225.2 156.2L214.2 167.2L212.2 168.2L210.2 170.0L209.2 170.2L207.2 172.0L197.2 177.0L195.5 177.0L192.2 179.0L189.5 179.0L188.2 180.0L186.5 180.0L185.2 181.0L181.5 181.0L180.2 182.0L174.5 182.0L173.2 183.0L156.5 183.0L155.2 184.0L143.5 184.0L142.2 183.0L131.8 183.0L130.8 182.0L130.8 16.8ZM73.8 14.8L76.2 14.8L77.5 15.8L91.2 15.8L92.5 14.8L95.2 14.8L97.5 16.0L98.0 16.8L98.0 353.0L97.0 354.0L73.8 354.0L72.8 353.0L72.8 15.8Z";

export function RaiLogo({ size = 56, tagline = true, dark = false, dot = "still", className = "", style }: {
  /** Height of the "Rai" letters in px; everything scales from it. */
  size?: number;
  tagline?: boolean;
  /** Light letters for dark backgrounds. */
  dark?: boolean;
  /** "still" — resting over the i; "drop" — keeps dropping onto it; "fast" — quicker (loading). */
  dot?: "still" | "drop" | "fast";
  className?: string;
  style?: CSSProperties;
}) {
  const ink = dark ? "#ffffff" : "#000000";
  const navy = dark ? "#c9cdfb" : "#000A47";
  const vbH = tagline ? 484 : 372;
  const dotCls = dot === "still" ? undefined : `logo-dot${dot === "fast" ? " logo-dot-fast" : ""}`;
  return (
    <svg role="img" aria-label="Rai — Recipe AI" viewBox={`0 0 640 ${vbH}`} height={(size * vbH) / 372} width={(size * 640) / 372}
      className={`select-none overflow-visible ${className}`} style={style}>
      <path d={R_PATH} fill={ink} fillRule="evenodd" />
      <text x="350" y="370" textLength="292" lengthAdjust="spacingAndGlyphs"
        style={{ fill: RAI_BLUE, fontFamily: '"Playfair Display", Georgia, serif', fontStyle: "italic", fontWeight: 700, fontSize: 306 }}>a{"ı"}</text>
      <g className={dotCls} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <circle cx="604.5" cy="144" r="30.5" fill={ink} />
      </g>
      {tagline && (
        <text x="40" y="472" textLength="560" lengthAdjust="spacing" fill={navy}
          style={{ fontFamily: '"Jost", "Nunito", system-ui, sans-serif', fontWeight: 400, fontSize: 76 }}>Recipe AI</text>
      )}
    </svg>
  );
}
