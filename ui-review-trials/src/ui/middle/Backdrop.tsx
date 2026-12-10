// The middle world behind every page (grades 7–8): warm paper by day, deep
// ink-violet by night, ruled as graph paper that fades out down the page,
// with a few flat, ink-outlined shapes tucked against the edges. Pure CSS
// and SVG, so it costs nothing behind lessons. `quiet` (lesson pages) keeps
// only the paper and a fainter grid.
import { useUiTheme } from "@/theme/UiTheme";

const LINE = "rgb(var(--m-line))";

export function MiddleBackdrop({ quiet = false }: { quiet?: boolean }) {
  const { dark } = useUiTheme();
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true" style={{ zIndex: 0, background: "rgb(var(--m-paper))", transition: "background 0.4s" }}>
      <div className="m-graph absolute inset-0"
        style={{ opacity: quiet ? 0.6 : 1, WebkitMaskImage: "linear-gradient(180deg, #000 0%, #000 35%, transparent 90%)", maskImage: "linear-gradient(180deg, #000 0%, #000 35%, transparent 90%)" }} />
      {!quiet && (
        <div style={{ opacity: dark ? 0.55 : 1 }}>
          {/* lower left: a lime quarter circle and a small coral dot */}
          <svg className="absolute -bottom-10 -left-10 hidden md:block" width="200" height="200" viewBox="0 0 200 200">
            <path d="M0 200 V40 A160 160 0 0 1 160 200 Z" fill="rgb(var(--m-lime))" stroke={LINE} strokeWidth="3" />
            <circle cx="176" cy="132" r="11" fill="rgb(var(--k-coral))" stroke={LINE} strokeWidth="3" />
          </svg>
          {/* right, half way down: a violet half disc with a sun-yellow burst */}
          <svg className="absolute -right-12 top-[46vh] hidden lg:block" width="160" height="220" viewBox="0 0 160 220">
            <path d="M160 10 A100 100 0 0 0 160 210 Z" fill="rgb(var(--k-primary))" stroke={LINE} strokeWidth="3" />
            <g transform="translate(46 34)">
              <path className="m-spin" d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6 Z" fill="rgb(var(--k-sun))" stroke={LINE} strokeWidth="3" strokeLinejoin="round" />
            </g>
          </svg>
          {/* left, a third of the way down: a sky-blue zigzag */}
          <svg className="absolute left-3 top-[34vh] hidden 2xl:block" width="64" height="26" viewBox="0 0 64 26">
            <path d="M3 20 L13 6 L23 20 L33 6 L43 20 L53 6 L61 18" fill="none" stroke="rgb(var(--k-sky))" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </div>
  );
}
