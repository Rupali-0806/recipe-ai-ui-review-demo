import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { RAI, RaiButton } from "@/components/rai/ui";
import { AGENT } from "@/features/agent/agent";

const steps = [
  {
    title: "Welcome to Recipe AI",
    body: "Every concept is a quest — cooked up with stories, chats, and real-world examples instead of dry worksheets.",
  },
  {
    title: `Meet ${AGENT.name}`,
    body: "Your learning guide explains each module step by step, works an example for you, and answers your doubts on the board.",
  },
  {
    title: "Level up",
    body: "Earn XP, unlock skill badges, and watch your streak grow as you finish quests and quizzes.",
  },
];

export function OnboardingModal({ storageKey = "recipeai-onboarding" }: { storageKey?: string }) {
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
            style={{ background: "rgba(255,255,255,0.92)", borderColor: "rgba(255,255,255,0.9)", backdropFilter: "blur(22px)", boxShadow: "0 30px 80px -20px rgba(35,40,80,0.45)" }}
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold"
              style={{ background: `${RAI.violet}1c`, color: RAI.violet }}>
              <Sparkles className="h-3.5 w-3.5" />
              Guided start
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
