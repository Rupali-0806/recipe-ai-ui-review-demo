import { Component, type ErrorInfo, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { PastelBlobBackdrop } from "@/components/ui/PastelBlobBackdrop";
import { RAI, glass } from "@/components/rai/ui";

// Last line of defence: a render error or a page chunk that fails to load
// (e.g. a tab left open across a deploy) shows a friendly reload card
// instead of a blank white screen.
export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="relative flex min-h-screen items-center justify-center p-4">
        <div className="fixed inset-0"><PastelBlobBackdrop /></div>
        <div role="alert" className="relative w-full max-w-md rounded-[28px] border p-8 text-center" style={glass}>
          <h1 className="font-display text-2xl font-extrabold" style={{ color: RAI.ink }}>Something went wrong</h1>
          <p className="mt-2 text-sm font-semibold" style={{ color: RAI.inkSoft }}>
            This page couldn't load. Reloading usually fixes it — your progress is saved.
          </p>
          <button type="button" onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white transition-all hover:brightness-105 active:scale-[0.98]"
            style={{ background: RAI.gradient, boxShadow: "0 8px 22px -10px rgba(91,110,232,0.7)" }}>
            <RotateCcw className="h-4 w-4" /> Reload page
          </button>
        </div>
      </div>
    );
  }
}
