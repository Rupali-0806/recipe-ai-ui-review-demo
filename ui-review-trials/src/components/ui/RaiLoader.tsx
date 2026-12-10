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
import { RaiLogo } from "@/ui/brand/RaiLogo";

/** The Rai logo (ui/brand/RaiLogo) with the dot of the i dropping onto it, lifted with a soft
 *  shadow. `fast` loops quicker (for loading); `still` leaves the dot resting over the i. */
export function RaiMark3D({ height = 64, fast = false, still = false, dark = false }: { height?: number; fast?: boolean; still?: boolean; dark?: boolean }) {
  return (
    <div className="relative select-none" style={{ filter: "drop-shadow(0 6px 6px rgba(35,40,90,0.18))" }}>
      <RaiLogo size={height} tagline={false} dark={dark} dot={still ? "still" : fast ? "fast" : "drop"} />
    </div>
  );
}

/** The app's loading animation: the 3D Rai mark with its dot dropping onto the i.
 *  `screen` fills the viewport (route and lesson loading); otherwise it sits in its section. */
export function RaiLoader({ label, screen = false, size = "md", className }: {
  label?: string; screen?: boolean; size?: "sm" | "md" | "lg"; className?: string;
}) {
  const height = { sm: 34, md: 52, lg: 72 }[size];
  // In a dark student look the mark and label turn light (data-theme is set on <html> by UiThemeProvider).
  const dark = typeof document !== "undefined" && document.documentElement.dataset.theme === "dark" && !!document.documentElement.dataset.ui;
  return (
    <div role="status" aria-live="polite" aria-label={label ?? "Loading"}
      className={clsx("flex flex-col items-center justify-center gap-3", screen ? "min-h-screen min-h-[100dvh] w-full" : "py-14", className)}>
      <div className="relative flex flex-col items-center">
        <RaiMark3D height={height} fast dark={dark} />
        {/* A soft floor shadow that breathes with the falling dot */}
        <span aria-hidden="true" className="rai-loader-floor mt-2 block rounded-[50%]"
          style={{ width: height * 1.4, height: Math.max(6, height / 7), background: "radial-gradient(closest-side, rgba(52,44,140,0.22), rgba(52,44,140,0))" }} />
      </div>
      {label && <p className="rai-loader-label text-sm font-semibold" style={{ color: "rgba(31,36,64,0.6)" }}>{label}</p>}
    </div>
  );
}
