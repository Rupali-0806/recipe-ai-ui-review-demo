// The app's teaching agent: she explains the module guides, voices the AI
// Explorer and MathLab walkthroughs, and answers students' doubts on her
// board. (Rai is the app's brand; the agent has her own name and face.)
// Change the name here and it changes everywhere in the interface; the
// backend's copy is AGENT_NAME in backend/app/services/board.py.
import { motion } from "framer-motion";
import { useId } from "react";

export const AGENT = {
  name: "Rio",
  /** Shown under her name. */
  role: "your learning guide",
} as const;

/** Rio's face: a glossy indigo orb with a friendly face. She blinks, and
 *  while she talks her mouth moves and a soft ring pulses around her. */
export function AgentAvatar({ speaking = false, size = 44 }: { speaking?: boolean; size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-full" aria-hidden="true"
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
        {/* eyes (they blink) */}
        <motion.g animate={{ scaleY: [1, 1, 0.12, 1, 1] }} transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.9, 0.93, 0.96, 1] }}
          style={{ transformOrigin: "24px 22px" }}>
          <ellipse cx="17.5" cy="22" rx="3" ry="3.8" fill="#fff" />
          <ellipse cx="30.5" cy="22" rx="3" ry="3.8" fill="#fff" />
          <circle cx="18.2" cy="22.8" r="1.6" fill="#231d63" />
          <circle cx="31.2" cy="22.8" r="1.6" fill="#231d63" />
        </motion.g>
        {/* cheeks */}
        <circle cx="13.5" cy="29" r="2.4" fill="#ff9ec4" opacity="0.45" />
        <circle cx="34.5" cy="29" r="2.4" fill="#ff9ec4" opacity="0.45" />
        {/* mouth: a smile, or talking */}
        {speaking ? (
          <motion.ellipse cx="24" cy="31.5" rx="3.4" ry={1.6} fill="#fff" animate={{ ry: [1.2, 2.8, 1.6, 3, 1.2] }} transition={{ duration: 0.7, repeat: Infinity }} />
        ) : (
          <path d="M19 30.5q5 4.5 10 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {/* a small spark: she's the one with the ideas */}
        <path d="M38.5 6.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffe08a" />
      </svg>
      {speaking && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: "rgba(125,111,234,0.16)" }} />}
    </span>
  );
}
