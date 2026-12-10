import { motion } from "framer-motion";
import clsx from "clsx";
import { RAI } from "@/components/rai/ui";

export function ProgressBar({
  value,
  className,
  trackClassName,
  fillClassName,
}: {
  value: number;
  className?: string;
  trackClassName?: string;
  /** Overrides the default Rai gradient fill. */
  fillClassName?: string;
}) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      className={clsx("h-3 w-full overflow-hidden rounded-full", trackClassName, className)}
      style={trackClassName ? undefined : { background: "rgba(31,36,64,0.07)" }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <motion.div
        className={clsx("h-full rounded-full", fillClassName)}
        style={fillClassName ? undefined : { background: RAI.gradient }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", damping: 15, stiffness: 120 }}
      />
    </div>
  );
}
