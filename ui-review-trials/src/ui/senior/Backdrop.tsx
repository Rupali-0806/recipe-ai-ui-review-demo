// The senior world behind every page: a near-neutral canvas with a quiet
// colour mesh at the top (indigo and sky by day, indigo and teal aurora by
// night) and a faint dot grid that fades out down the page. Pure CSS — no
// WebGL — so it costs nothing behind lessons. With reduced motion the mesh
// holds still.
import { useUiTheme } from "@/theme/UiTheme";

const DAY = { base: "#f6f7fb", a: "#c9c4ff", b: "#bfe4ff", c: "#ffd9e6" };
const NIGHT = { base: "#090b14", a: "#3a2fa8", b: "#0c5566", c: "#4b1e5e" };

export function SeniorBackdrop({ dark: forceDark, quiet = false }: { dark?: boolean; /** Lesson pages: mesh only, no grid. */ quiet?: boolean }) {
  const theme = useUiTheme();
  const dark = forceDark ?? theme.dark;
  const c = dark ? NIGHT : DAY;
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true" style={{ zIndex: 0, background: c.base, transition: "background 0.5s" }}>
      <div className="s-aurora absolute rounded-full" style={{ width: "58vmax", height: "38vmax", left: "-14vmax", top: "-22vmax", background: c.a, opacity: dark ? 0.42 : 0.55 }} />
      <div className="s-aurora s-aurora-b absolute rounded-full" style={{ width: "52vmax", height: "34vmax", right: "-16vmax", top: "-18vmax", background: c.b, opacity: dark ? 0.36 : 0.55 }} />
      <div className="s-aurora absolute rounded-full" style={{ width: "34vmax", height: "24vmax", left: "38%", top: "-20vmax", background: c.c, opacity: dark ? 0.22 : 0.3, animationDelay: "-12s" }} />
      {!quiet && <div className="s-grid absolute inset-0" />}
      {/* a soft fade so content below the fold sits on the plain canvas */}
      <div className="absolute inset-x-0 bottom-0 h-[55%]" style={{ background: `linear-gradient(180deg, transparent, ${c.base})` }} />
    </div>
  );
}
