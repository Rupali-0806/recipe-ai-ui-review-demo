// The company behind Recipe AI: EigenLoop Ai (Eigenloop AI Private Limited).
// The logo is used exactly as supplied in the brand kit (public/brand/, the
// horizontal lockup with its built-in margin trimmed): the colour version on
// light backgrounds, the white version on dark ones. Never recoloured, never
// retyped. Shown at 120 px wide by default (smaller than the kit's 160 px guide, by choice,
// so the credit stays quiet).
import { Link } from "react-router-dom";

export const COMPANY = "Eigenloop AI Private Limited";

const RATIO = 300 / 1697;

export function EigenloopLogo({ width = 120, dark = false, className = "" }: { width?: number; dark?: boolean; className?: string }) {
  return (
    <img src={`/brand/eigenloop-horizontal-${dark ? "white" : "color"}.svg`} alt="EigenLoop Ai"
      width={width} height={Math.round(width * RATIO)} draggable={false} className={`select-none ${className}`} />
  );
}

/** "A product of" over the EigenLoop Ai logo, with the legal line underneath when `legal` is set
 *  and links to the privacy pages when `links` is set. Text colours come from the caller
 *  (`className`), so it fits any page. */
export function MadeByEigenloop({ dark = false, legal = false, links = false, width = 120, className = "" }: {
  dark?: boolean; legal?: boolean; links?: boolean; width?: number; className?: string;
}) {
  return (
    <div className={`flex flex-col items-center gap-2 text-center ${className}`}>
      <span className="text-cap font-semibold uppercase tracking-[0.16em] opacity-75">A product of</span>
      <EigenloopLogo width={width} dark={dark} />
      {legal && <span className="text-cap opacity-80">© {new Date().getFullYear()} {COMPANY}</span>}
      {links && (
        <nav aria-label="Privacy and legal" className="flex flex-wrap justify-center gap-x-2.5 text-cap font-semibold">
          <Link to="/help" className="opacity-80 hover:underline hover:opacity-100">Help</Link>
          <span aria-hidden="true" className="opacity-40">·</span>
          <Link to="/legal/privacy" className="opacity-80 hover:underline hover:opacity-100">Privacy</Link>
          <span aria-hidden="true" className="opacity-40">·</span>
          <Link to="/legal/terms" className="opacity-80 hover:underline hover:opacity-100">Terms</Link>
          <span aria-hidden="true" className="opacity-40">·</span>
          <Link to="/legal" className="opacity-80 hover:underline hover:opacity-100">Our promise</Link>
        </nav>
      )}
    </div>
  );
}
