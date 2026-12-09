// The Rai mark in 3D, and the app's loading animation built from it.
//
// The supplied Rai mark (the "Rai" letters of the wordmark), rendered in 3D:
// stacked 1px drop-shadows extrude the letters into a deep indigo edge, a white
// gradient masked to the letter shapes adds a glossy top highlight, and a soft
// shadow grounds it. The letters and colours are the original asset's; only
// depth is added. The dot of the i is drawn separately (the image is the mark
// without it) so it can keep dropping onto the i: see .logo-dot in index.css.
// Its position and size are the original dot's, as a share of the image (measured on the 640×372 original).
import clsx from "clsx";

const LOGO = "/logos/rai-mark-nodot.webp";
const DOT = { left: `${(604.5 / 640) * 100}%`, top: `${(144 / 372) * 100}%`, size: `${(61 / 372) * 100}%` };
const EXTRUDE = [
  "drop-shadow(0.7px 0.9px 0 #3b3f8f)", "drop-shadow(0.7px 0.9px 0 #33377d)", "drop-shadow(0.7px 0.9px 0 #2b2e6b)",
  "drop-shadow(0.7px 0.9px 0 #24275b)",
  "drop-shadow(0 6px 5px rgba(35,40,90,0.22))",
].join(" ");

/** The 3D Rai mark with the dot of the i falling onto it. `fast` loops quicker (for loading);
 *  `still` leaves the dot resting on the i. */
export function RaiMark3D({ height = 64, fast = false, still = false }: { height?: number; fast?: boolean; still?: boolean }) {
  return (
    <div className="relative select-none" style={{ height, transform: "perspective(500px) rotateX(10deg)" }}>
      <img src={LOGO} alt="" className="h-full w-auto object-contain" style={{ filter: EXTRUDE }} draggable={false} />
      <span aria-hidden="true" className="absolute inset-0 pointer-events-none"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.1) 40%, rgba(255,255,255,0) 58%)",
          WebkitMaskImage: `url(${LOGO})`, maskImage: `url(${LOGO})`,
          WebkitMaskSize: "contain", maskSize: "contain",
          WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat",
          WebkitMaskPosition: "center", maskPosition: "center",
        }} />
      <span aria-hidden="true" className={clsx("absolute rounded-full pointer-events-none", !still && "logo-dot", !still && fast && "logo-dot-fast")}
        style={{
          left: DOT.left, top: DOT.top, height: DOT.size, aspectRatio: "1",
          translate: "-50% -50%",
          background: "radial-gradient(circle at 35% 30%, #6b6b78 0%, #1a1a22 45%, #000 70%)",
          filter: EXTRUDE,
        }} />
    </div>
  );
}

/** The app's loading animation: the 3D Rai mark with its dot dropping onto the i.
 *  `screen` fills the viewport (route and lesson loading); otherwise it sits in its section. */
export function RaiLoader({ label, screen = false, size = "md", className }: {
  label?: string; screen?: boolean; size?: "sm" | "md" | "lg"; className?: string;
}) {
  const height = { sm: 34, md: 52, lg: 72 }[size];
  return (
    <div role="status" aria-live="polite" aria-label={label ?? "Loading"}
      className={clsx("flex flex-col items-center justify-center gap-3", screen ? "min-h-screen min-h-[100dvh] w-full" : "py-14", className)}>
      <div className="relative flex flex-col items-center">
        <RaiMark3D height={height} fast />
        {/* A soft floor shadow that breathes with the falling dot */}
        <span aria-hidden="true" className="rai-loader-floor mt-2 block rounded-[50%]"
          style={{ width: height * 1.4, height: Math.max(6, height / 7), background: "radial-gradient(closest-side, rgba(52,44,140,0.22), rgba(52,44,140,0))" }} />
      </div>
      {label && <p className="text-sm font-semibold" style={{ color: "rgba(31,36,64,0.6)" }}>{label}</p>}
    </div>
  );
}
