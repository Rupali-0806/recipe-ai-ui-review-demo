// Rio as she appears in the junior look: the 3D character where the device can
// draw it, the 2D avatar otherwise (no WebGL, reduced motion, or until the 3D
// Rio has drawn its first frame). three.js lives in its own chunk, fetched only
// when a page with Rio opens.
import { lazy, Suspense, useMemo, useState } from "react";
import { AgentAvatar } from "@/features/agent/agent";
import { useUiTheme } from "@/theme/UiTheme";
import type { RioMood, RioVariant } from "@/ui/three/Rio3D";

export type { RioMood };

const Rio3D = lazy(() => import("@/ui/three/Rio3D"));

let webgl: boolean | null = null;
export function canDraw3D() {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { webgl = false; }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) webgl = false;
  return webgl;
}

/** Each grade band's Rio: bubble gum (Grades 5–6), the geode (7–8), the stones (9–10); the orb elsewhere. */
const VARIANT: Record<string, RioVariant> = { junior: "gum", middle: "gem", senior: "stones" };

/** What shows for the split second before the 3D Rio has drawn: a soft shape in that Rio's own colours (never the
 *  old purple orb), so nothing changes but the detail when the 3D one fades in. */
const STAND_IN: Partial<Record<RioVariant, { bg: string; shape: string }>> = {
  gum: { bg: "radial-gradient(circle at 35% 30%, #ffd1ea 0%, #ff8cc6 45%, #e0569c 100%)", shape: "48% 48% 44% 44% / 54% 54% 40% 40%" },
  gem: { bg: "radial-gradient(circle at 50% 60%, #8b5cf6 0%, #5b21b6 32%, #6d6152 36%, #4a4038 100%)", shape: "50%" },
  stones: { bg: "radial-gradient(circle at 45% 35%, rgb(var(--brand-soft)) 0%, rgb(var(--brand)) 55%, rgb(var(--brand-lip)) 100%)", shape: "18% 18% 50% 50% / 24% 24% 76% 76%" },
};

export function Rio({ mood = "idle", size = 220, className = "", dark: forceDark, variant: forceVariant }: { mood?: RioMood; size?: number; className?: string; dark?: boolean; variant?: RioVariant }) {
  const theme = useUiTheme();
  const variant = forceVariant ?? VARIANT[theme.kind ?? ""] ?? "orb";
  const dark = forceDark ?? theme.dark;
  const three = useMemo(canDraw3D, []);
  const [ready, setReady] = useState(false);
  const look = STAND_IN[variant];
  const avatar = look
    ? <span style={{ width: Math.round(size * 0.5), height: Math.round(size * 0.46), background: look.bg, borderRadius: look.shape, boxShadow: "0 10px 18px -12px rgb(0 0 0 / 0.45)" }} />
    : <AgentAvatar size={Math.round(size * 0.62)} speaking={mood === "talk"} />;
  if (!three) return <div className={className} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: size, height: size }}>{avatar}</div>;
  // The flat Rio holds the spot until the 3D Rio has drawn its first frame, then the 3D one fades in.
  return (
    <div className={className} style={{ position: "relative", width: size, height: size }}>
      {!ready && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{avatar}</div>}
      <Suspense fallback={null}>
        <Rio3D key={variant} mood={mood} dark={dark} variant={variant} onReady={() => setReady(true)}
          style={{ width: size, height: size, opacity: ready ? 1 : 0, transition: "opacity 0.35s ease" }} />
      </Suspense>
    </div>
  );
}
