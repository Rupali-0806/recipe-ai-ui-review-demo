// The app's teaching agent: she explains the module guides, voices the AI
// Explorer and MathLab walkthroughs, and answers students' doubts on her
// board. (Rai is the app's brand; the agent has her own name and face.)
// Change the name here and it changes everywhere in the interface; the
// backend's copy is AGENT_NAME in backend/app/services/board.py.
import { motion } from "framer-motion";
import { useEffect, useId, useRef } from "react";
import { lookFrom, onPointer } from "@/ui/pointer";

export const AGENT = {
  name: "Rio",
  /** Shown under her name. */
  role: "your learning guide",
} as const;

/** Rio's face: a glossy indigo orb with a friendly face. She blinks, and
 *  while she talks her mouth moves and a soft ring pulses around her. */
export function AgentAvatar({ speaking = false, size = 44 }: { speaking?: boolean; size?: number }) {
  const id = useId().replace(/:/g, "");
  // Her pupils follow the pointer anywhere on the screen (ui/pointer).
  const box = useRef<HTMLSpanElement>(null);
  const eyes = useRef<SVGGElement>(null);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const look = () => {
      if (!box.current || !eyes.current) return;
      const g = lookFrom(box.current.getBoundingClientRect());
      eyes.current.setAttribute("transform", `translate(${(g.x * 1.4).toFixed(2)} ${(-g.y * 1.2).toFixed(2)})`);
    };
    look();
    const off = onPointer(look);
    const rest = setInterval(look, 1000); // eases back to the front when the pointer rests
    return () => { off(); clearInterval(rest); };
  }, []);
  return (
    <span ref={box} className="relative inline-flex shrink-0 items-center justify-center rounded-full" aria-hidden="true"
      style={{ width: size, height: size, boxShadow: speaking ? "0 0 0 5px rgba(125,111,234,0.18)" : "0 8px 18px -10px rgba(91,110,232,0.9)" }}>
      <svg viewBox="0 0 48 48" width={size} height={size}>
        <defs>
          <radialGradient id={`o${id}`} cx="34%" cy="28%" r="78%">
            <stop offset="0" stopColor="#c3bcff" />
            <stop offset="0.5" stopColor="#7466e6" />
            <stop offset="1" stopColor="#3b3399" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="24" r="23" fill={`url(#o${id})`} />
        <ellipse cx="16.5" cy="12.5" rx="7.5" ry="4" fill="#fff" opacity="0.35" transform="rotate(-28 16.5 12.5)" />
        {/* No face: while she talks, a soft light pulses inside the orb. */}
        {speaking && <motion.circle cx="24" cy="25" r="9" fill="#fff" initial={{ opacity: 0.15, scale: 0.7 }} animate={{ opacity: [0.15, 0.4, 0.15], scale: [0.7, 1.05, 0.7] }} transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "24px 25px" }} />}
        {/* a small spark: she's the one with the ideas */}
        <path d="M38.5 6.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffe08a" />
      </svg>
      {speaking && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: "rgba(125,111,234,0.16)" }} />}
    </span>
  );
}
