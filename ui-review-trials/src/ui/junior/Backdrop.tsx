// The junior world behind every page: a calm pastel colour wash (lavender,
// peach, sky, mint) whose soft blobs drift very slowly, a fine film grain, and
// — where there is room for them — glossy 3D shapes floating around the edges
// (ui/three/Shapes3D). At night the wash turns deep indigo and the shapes glow.
// Behind full-screen lessons only the wash is drawn, so the GPU stays free for
// the lesson; with reduced motion or no WebGL, the wash stands alone and still.
import { lazy, Suspense, useMemo } from "react";
import { useUiTheme } from "@/theme/UiTheme";

const Shapes3D = lazy(() => import("@/ui/three/Shapes3D"));

let webgl: boolean | null = null;
function canDraw3D() {
  if (webgl !== null) return webgl;
  try { const c = document.createElement("canvas"); webgl = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { webgl = false; }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) webgl = false;
  return webgl;
}

const DAY = { base: "#f5f2ff", blobs: ["#d8ceff", "#ffdcc8", "#cfe6ff", "#d3f4e6"] };
const NIGHT = { base: "#0d0e2c", blobs: ["#3a2a8f", "#6a2c74", "#1d3d8f", "#124f5c"] };

export function JuniorBackdrop({ hills = true, dark: forceDark }: {
  /** Draw the floating 3D shapes (pages with room for them). Lesson pages pass false. */
  hills?: boolean;
  dark?: boolean;
  /** Kept for older callers; the old sky's sun and extras are gone. */
  sunSide?: unknown;
  quiet?: boolean;
}) {
  const theme = useUiTheme();
  const dark = forceDark ?? theme.dark;
  const c = dark ? NIGHT : DAY;
  const three = useMemo(canDraw3D, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true" style={{ zIndex: 0, background: c.base, transition: "background 0.6s" }}>
      {/* drifting colour wash */}
      <div className="k-blob k-blob-a absolute rounded-full" style={{ width: "62vmax", height: "62vmax", left: "-18vmax", top: "-22vmax", background: c.blobs[0], opacity: dark ? 0.55 : 0.9 }} />
      <div className="k-blob k-blob-b absolute rounded-full" style={{ width: "56vmax", height: "56vmax", right: "-20vmax", top: "-8vmax", background: c.blobs[1], opacity: dark ? 0.45 : 0.85 }} />
      <div className="k-blob k-blob-c absolute rounded-full" style={{ width: "60vmax", height: "60vmax", left: "-12vmax", bottom: "-30vmax", background: c.blobs[2], opacity: dark ? 0.5 : 0.85 }} />
      <div className="k-blob k-blob-d absolute rounded-full" style={{ width: "50vmax", height: "50vmax", right: "-14vmax", bottom: "-24vmax", background: c.blobs[3], opacity: dark ? 0.45 : 0.8 }} />
      {/* a soft light from the top centre */}
      <div className="absolute inset-0" style={{ background: dark
        ? "radial-gradient(ellipse 70% 50% at 50% -10%, rgba(140,120,255,0.22), transparent 70%)"
        : "radial-gradient(ellipse 70% 50% at 50% -10%, rgba(255,255,255,0.9), transparent 70%)" }} />

      {/* glossy 3D shapes */}
      {hills && three && (
        <Suspense fallback={null}>
          <div className="absolute inset-0 k-fade-in"><Shapes3D dark={dark} /></div>
        </Suspense>
      )}

      {/* fine film grain over everything */}
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: dark ? 0.08 : 0.06, mixBlendMode: dark ? "screen" : "multiply" }}>
        <filter id="k-grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#k-grain)" />
      </svg>
    </div>
  );
}
