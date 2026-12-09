// The teaching agent (features/agent) as the AI Explorer and MathLab guide:
// her face and the frosted card she talks from.
import { Volume2, VolumeX } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { RAI } from "@/components/rai/ui";
import { AGENT, AgentAvatar } from "@/features/agent/agent";

/** The agent's face (kept under this name for the pages that already use it). */
export const RaiAvatar = AgentAvatar;

export const guideGlass: CSSProperties = {
  background: "rgba(255,255,255,0.78)",
  borderColor: "rgba(255,255,255,0.9)",
  backdropFilter: "blur(18px)",
  WebkitBackdropFilter: "blur(18px)",
  boxShadow: "0 24px 60px -30px rgba(35,40,80,0.45)",
};

/** The card the agent talks from: face, name, a voice toggle, then whatever the page puts inside. */
export function GuideCard({ title = `${AGENT.name} · ${AGENT.role}`, subtitle, speaking, voice, children, className = "" }: {
  title?: string; subtitle?: string; speaking?: boolean;
  voice?: { supported: boolean; enabled: boolean; toggle: () => void };
  children: ReactNode; className?: string;
}) {
  return (
    <section className={`rounded-3xl border p-4 sm:p-5 ${className}`} style={guideGlass} aria-label={`${AGENT.name}, ${AGENT.role}`}>
      <div className="flex items-center gap-3">
        <RaiAvatar speaking={speaking} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-extrabold leading-tight" style={{ color: RAI.ink }}>{title}</p>
          {subtitle && <p className="text-xs font-semibold truncate" style={{ color: RAI.inkSoft }}>{subtitle}</p>}
        </div>
        {voice?.supported && (
          <button type="button" onClick={voice.toggle} aria-pressed={voice.enabled}
            aria-label={voice.enabled ? `Turn ${AGENT.name}'s voice off` : `Turn ${AGENT.name}'s voice on`}
            className="rounded-full p-2 border transition-colors hover:bg-white"
            style={{ background: "rgba(255,255,255,0.7)", borderColor: RAI.line, color: voice.enabled ? RAI.violet : RAI.inkSoft }}>
            {voice.enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
