// The header over every lesson canvas (CT lessons, AI Explorer experiments and
// any module added later): Back, the module line and title, then the lesson's
// own steps and actions on the right. Full width, like the canvas card
// under it (16px gutters).
import { Check, ChevronLeft, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

export function LessonHeader({ eyebrow, code, title, children, onBack }: {
  eyebrow: string;
  /** A short code shown faintly before the title (e.g. G5.1). */
  code?: string;
  title: string;
  /** Steps and actions, on the right. */
  children?: ReactNode;
  /** Where Back goes; the roadmap by default. */
  onBack?: () => void;
}) {
  const navigate = useNavigate();
  return (
    <header className="relative z-10 w-full flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4 pb-3">
      <button onClick={onBack ?? (() => navigate("/student/roadmap"))}
        className="flex items-center gap-1 text-[17px] font-bold hover:opacity-70 transition-opacity shrink-0" style={{ color: "#1F2440" }}>
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <div className="flex-1 min-w-[200px]">
        <p className="text-sm font-bold uppercase tracking-wider truncate" style={{ color: "#7d6fea" }}>{eyebrow}</p>
        <h1 className="font-display text-xl sm:text-2xl font-extrabold truncate" style={{ color: "#1F2440" }}>
          {code && <span style={{ color: "rgba(31,36,64,0.45)" }}>{code}</span>} {title}
        </h1>
      </div>
      {children}
    </header>
  );
}

export type LessonStep = { id: string; label: string; icon?: LucideIcon; done?: boolean; onClick?: () => void; glow?: boolean };

/** A lesson's steps as one pill: the current step highlighted, finished ones ticked, the next one glowing when it's time. */
export function LessonSteps({ steps, current, label = "Lesson steps" }: { steps: LessonStep[]; current: number; label?: string }) {
  return (
    <nav aria-label={label} className="flex items-center rounded-full p-1 border shrink-0"
      style={{ background: "rgba(255,255,255,0.72)", borderColor: "rgba(255,255,255,0.85)", backdropFilter: "blur(10px)" }}>
      {steps.map((s, i) => {
        const now = i === current;
        const finished = !!s.done && !now;
        const Icon = finished ? Check : s.icon;
        const Tag = s.onClick ? "button" : "span";
        return (
          <Fragment key={s.id}>
            {i > 0 && <span className="w-3 sm:w-4 h-0.5 rounded-full mx-0.5" style={{ background: i <= current ? "#7d6fea" : "rgba(31,36,64,0.15)" }} />}
            <Tag {...(s.onClick ? { type: "button" as const, onClick: () => !now && s.onClick?.() } : {})} aria-current={now ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold transition-all ${s.glow ? "ring-4 ring-[#7d6fea]/30 animate-pulse" : ""}`}
              style={now
                ? { background: "linear-gradient(135deg,#a79cf5 0%,#7d6fea 55%,#5B6EE8 100%)", color: "#fff", boxShadow: "0 8px 18px -10px rgba(91,110,232,0.9)" }
                : s.glow ? { background: "#7d6fea", color: "#fff" }
                : { color: finished ? "#15803d" : "#1F2440" }}>
              {Icon && <Icon className="h-3.5 w-3.5" />}
              <span className={now || s.glow ? "" : "hidden sm:inline"}>{s.label}</span>
            </Tag>
          </Fragment>
        );
      })}
    </nav>
  );
}
