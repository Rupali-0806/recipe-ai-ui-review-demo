import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { RAI, RaiButton } from "@/components/rai/ui";
import { AGENT } from "@/features/agent/agent";

// A short tour of the student layout, shown once (the key changes when the layout does).
const steps = [
  {
    title: "Welcome to Rai",
    body: "Here is a quick tour of your home, so you always know where things are. It takes ten seconds.",
  },
  {
    title: "Keep going",
    body: "The big box at the top shows your next lesson and the button to carry on. Tap the numbers in it (done, streak, XP, level, badges) to open My progress or your Badges.",
  },
  {
    title: "Your courses",
    body: "Below it, switch between Computational Thinking and AI Explorer. Open a chapter to see its topics, then press Start, Resume or Review.",
  },
  {
    title: `Ask ${AGENT.name}`,
    body: `In any lesson, press Ask ${AGENT.name} when you are stuck. ${AGENT.name} explains it on a board, step by step.`,
  },
  {
    title: "Top right",
    body: "Your photo opens your profile, where you can change your look and switch between light and dark. The bell shows notes from your teacher, and the arrow logs you out. Need more? Help is at the bottom of every page.",
  },
];

export function OnboardingModal({ storageKey = "rai-tour-v2" }: { storageKey?: string }) {
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return !localStorage.getItem(storageKey);
  });
  const [idx, setIdx] = useState(0);

  const finish = () => {
    localStorage.setItem(storageKey, "1");
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(31,36,64,0.28)", backdropFilter: "blur(3px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            layout
            role="dialog"
            aria-modal="true"
            aria-label={steps[idx].title}
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            className="relative w-full max-w-lg rounded-[28px] border p-6 sm:p-8"
            style={{ background: "var(--rai-card)", borderColor: "var(--rai-card-line)", boxShadow: "0 30px 80px -20px rgba(20,22,50,0.45)" }}
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold"
              style={{ background: `color-mix(in srgb, ${RAI.violet} 11%, transparent)`, color: RAI.violet }}>
              <Sparkles className="h-3.5 w-3.5" />
              Quick tour
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight" style={{ color: RAI.ink }}>{steps[idx].title}</h2>
            <p className="mt-3 text-base" style={{ color: RAI.inkSoft }}>{steps[idx].body}</p>

            <div className="mt-8 flex items-center gap-2">
              {steps.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setIdx(i)}
                  className="h-2 flex-1 rounded-full transition"
                  style={{ background: i === idx ? RAI.gradient : "rgba(31,36,64,0.1)" }}
                  aria-label={`Step ${i + 1}`}
                  aria-current={i === idx ? "step" : undefined}
                />
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button type="button" onClick={finish} className="text-sm font-bold underline-offset-4 hover:underline" style={{ color: RAI.inkSoft }}>
                Skip
              </button>
              {idx < steps.length - 1 ? (
                <RaiButton size="lg" onClick={() => setIdx((v) => v + 1)}>
                  Next
                  <ArrowRight className="h-4 w-4" />
                </RaiButton>
              ) : (
                <RaiButton size="lg" onClick={finish}>
                  Let&apos;s start
                  <ArrowRight className="h-4 w-4" />
                </RaiButton>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
