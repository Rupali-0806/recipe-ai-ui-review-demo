// The bar under the explanation board: the agent's face and name, what she is
// saying as a subtitle that lights up word by word as she says it, and the
// playback controls. Used by the module guides and the doubt answers.
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { ReactNode } from "react";
import { AGENT, AgentAvatar } from "@/features/agent/agent";
import type { Narration } from "./useNarration";
import { useNewLook } from "@/theme/UiTheme";

const INK = "#1F2440";

/** A sentence whose words light up as they are spoken (`progress` 0–1). */
export function KaraokeText({ text, progress, className = "" }: { text: string; progress: number; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  const lit = Math.round(progress * words.length + 0.4);
  return (
    <p className={className} aria-live="polite">
      {words.map((w, i) => (
        <span key={i} className="k-karaoke transition-colors duration-200" data-lit={i < lit || undefined} style={{ color: i < lit ? INK : "rgba(31,36,64,0.32)" }}>
          {w}{i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}

function Btn({ label, onClick, disabled, primary, children }: { label: string; onClick: () => void; disabled?: boolean; primary?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`shrink-0 rounded-full flex items-center justify-center transition-all disabled:opacity-30 hover:-translate-y-0.5 active:translate-y-0 ${primary ? "w-12 h-12" : "w-9 h-9 hover:bg-[rgb(var(--brand) / 0.12)]"}`}
      style={primary
        ? { background: "rgb(var(--brand))", color: "rgb(var(--brand-on))", boxShadow: "0 4px 0 rgb(var(--brand-lip)), 0 12px 22px -10px rgb(var(--brand-lip) / 0.95)" }
        : { color: "rgb(var(--brand-ink))" }}>
      {children}
    </button>
  );
}

export function NarrationDock({ n, text, onPrev, onNext, prevDisabled, footer }: {
  n: Narration; text: string;
  onPrev?: () => void; onNext?: () => void; prevDisabled?: boolean;
  /** Under the subtitle (e.g. the scene timeline). */
  footer?: ReactNode;
}) {
  const status = n.blocked ? "Tap play to hear her" : n.speaking ? "Speaking" : n.playing ? "…" : n.done ? "Done" : "Paused";
  const junior = useNewLook();
  if (junior) return (
    <div className="flex items-center gap-3 rounded-[26px] border-2 border-k-border bg-k-surface px-3 py-2.5 sm:gap-4 sm:px-4 font-kidbody" style={{ boxShadow: "var(--k-card-shadow)" }}>
      <span className="relative shrink-0">
        <AgentAvatar speaking={n.speaking} size={46} />
        <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 text-cap font-extrabold ${n.speaking ? "bg-k-primary text-k-on-primary" : "bg-k-surface-3 text-k-ink-soft"}`}>{status}</span>
      </span>
      <div className="min-w-0 flex-1">
        {n.blocked
          ? <p className="text-copy-lg font-bold text-k-ink sm:text-lead">Tap play to hear {AGENT.name}.</p>
          : <KaraokeText text={text} progress={n.progress} className="text-copy-lg font-bold leading-snug sm:text-lead" />}
        {footer && <div className="mt-2.5">{footer}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {onPrev && <button type="button" className="k-icon-btn !h-10 !w-10" onClick={onPrev} disabled={prevDisabled} aria-label="Previous"><ChevronLeft className="h-5 w-5" /></button>}
        <button type="button" className="k-btn !h-12 !w-12 !min-h-0 !rounded-full !p-0" onClick={() => (n.playing ? n.pause() : n.play())} aria-label={n.playing ? "Pause" : "Play"}>
          {n.playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-[1px]" />}
        </button>
        {onNext && <button type="button" className="k-icon-btn !h-10 !w-10" onClick={onNext} aria-label="Next"><ChevronRight className="h-5 w-5" /></button>}
        <span className="hidden sm:contents">
          <button type="button" className="k-icon-btn !h-10 !w-10" onClick={n.replay} aria-label="Say it again"><RotateCcw className="h-4 w-4" /></button>
          <button type="button" className="k-icon-btn !h-10 !w-10" onClick={() => n.setMuted(!n.muted)} aria-label={n.muted ? "Turn the voice on" : "Turn the voice off"}>
            {n.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </span>
      </div>
    </div>
  );
  return (
    <div className="rounded-[26px] border px-3 py-3 sm:px-4 flex items-center gap-3 sm:gap-4"
      style={{ background: "rgba(255,255,255,0.86)", borderColor: "rgba(255,255,255,0.95)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)",
        boxShadow: "0 24px 50px -30px rgba(40,34,110,0.5), 0 1px 0 #fff inset" }}>
      <div className="hidden sm:flex flex-col items-center gap-1 shrink-0 w-[70px]">
        <AgentAvatar speaking={n.speaking} size={50} />
        <span className="text-cap font-black leading-none" style={{ color: INK }}>{AGENT.name}</span>
        <span className="text-cap font-bold leading-none" style={{ color: n.speaking ? "rgb(var(--brand-ink))" : "rgba(31,36,64,0.45)" }}>{status}</span>
      </div>
      <span className="sm:hidden shrink-0"><AgentAvatar speaking={n.speaking} size={40} /></span>
      <div className="flex-1 min-w-0">
        {n.blocked
          ? <p className="font-semibold text-copy sm:text-lead" style={{ color: INK }}>Tap play to hear {AGENT.name}.</p>
          : <KaraokeText text={text} progress={n.progress} className="font-semibold text-copy sm:text-lead leading-snug" />}
        {footer && <div className="mt-2.5">{footer}</div>}
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        {onPrev && <Btn label="Previous" onClick={onPrev} disabled={prevDisabled}><ChevronLeft className="h-5 w-5" /></Btn>}
        <Btn label={n.playing ? "Pause" : "Play"} onClick={() => (n.playing ? n.pause() : n.play())} primary>
          {n.playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-[1px]" />}
        </Btn>
        {onNext && <Btn label="Next" onClick={onNext}><ChevronRight className="h-5 w-5" /></Btn>}
        <span className="hidden sm:block w-px h-7 mx-1" style={{ background: "rgba(31,36,64,0.1)" }} />
        <span className="hidden sm:contents">
          <Btn label="Say it again" onClick={n.replay}><RotateCcw className="h-4 w-4" /></Btn>
          <Btn label={n.muted ? "Turn the voice on" : "Turn the voice off"} onClick={() => n.setMuted(!n.muted)}>
            {n.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Btn>
        </span>
      </div>
    </div>
  );
}
