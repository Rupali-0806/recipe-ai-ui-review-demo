// ── App backdrop ─────────────────────────────────────────────────────────────
// The one background used behind every page past the sign-in screen: the
// pastel abstract artwork, drawn as vector shapes (see PastelArt) with a
// light white wash (30% — matching Login.tsx's LoginBackdrop convention of
// "X% transparency" meaning a bg-white/X wash on top of the artwork) so
// page content stays readable over it. Any new page should reuse this
// component rather than rolling its own background, so the whole app past
// login stays visually consistent.
//
// `animated` lets the shapes drift very slowly; off by default so other
// pages stay still.
import { PastelArt } from "@/components/ui/PastelArt";

export function PastelBlobBackdrop({ animated = false }: { animated?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <PastelArt animated={animated} />
      <div className="absolute inset-0 bg-white/30" />
    </div>
  );
}
