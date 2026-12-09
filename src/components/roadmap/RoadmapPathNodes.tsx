// The progress ring and stat cards shown on the student's progress page.
import { motion } from "framer-motion";
import { Compass, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { RAI, glass } from "@/components/rai/ui";

// One path way-point per subtopic.
export interface PathItem {
  id: string;
  title: string;
  subject: string;
  href: string;
  completed: boolean;
  mastery: number | null;
}

// The stats panel's hero progress ring card ("N / M quests complete").
export function ProgressRingCard({ pct, completedCount, totalCount }: {
  pct: number; completedCount: number; totalCount: number;
}) {
  const circumference = 2 * Math.PI * 46;
  const [ringReady, setRingReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRingReady(true), 500);
    return () => clearTimeout(t);
  }, []);
  const dashOffset = ringReady ? circumference * (1 - pct / 100) : circumference;

  return (
    <motion.div
      className="relative rounded-3xl p-6 flex items-center gap-5 flex-wrap"
      style={{ background: `linear-gradient(135deg, ${RAI.navy} 0%, ${RAI.blue} 100%)`, boxShadow: "0 18px 40px -20px rgba(91,110,232,0.75)" }}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
        <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,0.14), transparent 70%)" }} />
      </div>

      <div className="relative shrink-0 inline-block">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="46" fill="none" strokeWidth="6" stroke="rgba(255,255,255,0.18)" />
          <circle
            cx="50" cy="50" r="46" fill="none" strokeWidth="6"
            stroke="white"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.34,1.56,0.64,1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.p className="text-base font-extrabold text-white leading-none"
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: "spring", stiffness: 300 }}>
            {pct}%
          </motion.p>
        </div>
      </div>

      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
          <Compass className="w-3.5 h-3.5 text-white/85 shrink-0" />
          <p className="text-[10px] font-extrabold text-white/85 uppercase tracking-widest whitespace-nowrap">Journey Progress</p>
        </div>
        <p className="font-extrabold text-white text-lg leading-tight">
          {completedCount} / {totalCount}
        </p>
        <p className="text-[11px] font-semibold text-white/85">quests complete</p>
      </div>
    </motion.div>
  );
}

export interface StatCardDef {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  bg: string;
}

// The stats panel's 2-column grid of stat cards (Experience/Level/Streak/...).
export function StatCardsGrid({ cards }: { cards: StatCardDef[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((s, i) => (
        <motion.div
          key={s.label}
          className="rounded-3xl p-4 flex flex-col gap-2 cursor-default border"
          style={glass}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + i * 0.05, duration: 0.4 }}
          whileHover={{ y: -2 }}
        >
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: s.bg }}>
            <s.icon className="w-4 h-4" style={{ color: s.color }} />
          </div>
          <div>
            <p className="font-display font-extrabold text-xl leading-none" style={{ color: RAI.ink }}>{s.value}</p>
            <p className="text-[10px] font-bold tracking-wide uppercase mt-1" style={{ color: RAI.inkSoft }}>{s.label}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
