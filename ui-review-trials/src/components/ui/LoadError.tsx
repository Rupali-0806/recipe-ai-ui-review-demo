// A friendly "that didn't load" message for the student pages, with a Try again
// button — used where a request can fail on weak school Wi-Fi, so a student sees
// what happened instead of an empty screen or misleading zeros. Styled with the
// k-* tokens, so it fits every look.
import { RotateCw, WifiOff } from "lucide-react";
import { useState } from "react";

export function LoadError({ what = "this", onRetry, compact = false }: {
  /** What did not load, e.g. "your lessons". */
  what?: string;
  /** Runs again whatever failed; may return a promise (the button spins until it settles). */
  onRetry: () => unknown;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    try { await onRetry(); } finally { setBusy(false); }
  };
  return (
    <div role="alert" className={`k-card flex items-center gap-4 ${compact ? "p-4" : "flex-col p-8 text-center sm:flex-row sm:text-left"}`}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-k-coral-soft"><WifiOff className="h-6 w-6 text-k-coral-ink" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-kid text-lead font-semibold text-k-ink">We couldn’t load {what}</p>
        <p className="text-ui font-medium text-k-ink-soft">Check your internet connection, then try again.</p>
      </div>
      <button type="button" onClick={retry} disabled={busy} className="k-btn k-btn-sm shrink-0">
        <RotateCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Try again
      </button>
    </div>
  );
}
