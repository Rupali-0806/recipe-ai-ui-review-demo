// The header over every lesson canvas (CT lessons, AI Explorer experiments and
// any module added later): Back, the module line and title, then the lesson's
// own steps and actions on the right. Full width, like the canvas card
// under it (16px gutters).
import { Check, ChevronLeft, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useNewLook, useUiTheme } from "@/theme/UiTheme";

export function LessonHeader({ eyebrow, code, title, children, onBack }: {
  eyebrow: string;
  /** A short code shown faintly before the title (e.g. G5.1). */
  code?: string;
  title: string;
  /** Steps and actions, on the right. */
  children?: ReactNode;
  /** Where Back goes; the student home page by default. */
  onBack?: () => void;
}) {
  const navigate = useNavigate();
  // Grades 5–6: the header is a floating white bar, like the side menu on their other pages.
  const kids = useUiTheme().kind === "junior";
  if (useNewLook()) return (
    <header className={kids
      ? "relative z-10 mx-3 mb-3 mt-3 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-[24px] border-[1.5px] border-k-border bg-k-surface/95 px-3 py-2.5 font-kidbody backdrop-blur-xl sm:mx-4 sm:px-4 shadow-[var(--k-card-shadow)]"
      : "relative z-10 w-full flex flex-wrap items-center gap-x-2 sm:gap-x-4 gap-y-3 px-3 sm:px-5 pt-4 pb-3 font-kidbody"}>
      <button type="button" onClick={onBack ?? (() => navigate("/student/home"))} className="k-icon-btn shrink-0" aria-label="Back">
        <ChevronLeft className="h-6 w-6" strokeWidth={2.8} />
      </button>
      <div className="flex-1 min-w-[200px]">
        <p className="text-meta font-extrabold uppercase tracking-[0.12em] truncate text-k-primary-ink">{eyebrow}</p>
        {/* Long lesson titles wrap onto a second line rather than being cut off. */}
        <h1 className="font-kid text-h6 sm:text-h5 xl:text-h4 font-semibold leading-tight line-clamp-2 text-k-ink" title={title}>
          {code && <span className="mr-2 inline-flex translate-y-[-3px] items-center rounded-full bg-k-primary-soft px-2.5 py-0.5 align-middle font-kidbody text-sm font-extrabold text-k-primary-ink">{code}</span>}
          {title}
        </h1>
      </div>
      {children}
    </header>
  );
  return (
    <header className="relative z-10 w-full flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4 pb-3">
      <button onClick={onBack ?? (() => navigate("/student/home"))}
        className="flex items-center gap-1 text-lead font-bold hover:opacity-70 transition-opacity shrink-0" style={{ color: "#1F2440" }}>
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
  if (useNewLook()) return <JuniorSteps steps={steps} current={current} label={label} />;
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
            {i > 0 && <span className="w-3 sm:w-4 h-0.5 rounded-full mx-0.5" style={{ background: i <= current ? "rgb(var(--brand))" : "rgba(31,36,64,0.15)" }} />}
            <Tag {...(s.onClick ? { type: "button" as const, onClick: () => !now && s.onClick?.() } : {})} aria-current={now ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold transition-all ${s.glow ? "ring-4 ring-[#7d6fea]/30 animate-pulse" : ""}`}
              style={now
                ? { background: "rgb(var(--brand))", color: "rgb(var(--brand-on))", boxShadow: "0 3px 0 rgb(var(--brand-lip)), 0 8px 18px -10px rgb(var(--brand-lip) / 0.9)" }
                : s.glow ? { background: "rgb(var(--brand))", color: "rgb(var(--brand-on))" }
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

/** The junior path: chunky step buttons joined by a track that fills as the student moves along. */
function JuniorSteps({ steps, current, label }: { steps: LessonStep[]; current: number; label: string }) {
  // Inside the junior look's white header bar the track is a soft grey groove instead of glass.
  const kids = useUiTheme().kind === "junior";
  return (
    <nav aria-label={label} className={`${kids ? "bg-k-surface-2" : "k-glass"} flex items-center rounded-full p-1 sm:p-1.5 shrink-0`}>
      {steps.map((s, i) => {
        const now = i === current;
        const finished = !!s.done && !now;
        const Icon = finished ? Check : s.icon;
        const Tag = s.onClick ? "button" : "span";
        return (
          <Fragment key={s.id}>
            {i > 0 && <span aria-hidden="true" className="mx-0.5 sm:mx-1 h-1.5 w-2 sm:w-6 rounded-full" style={{ background: i <= current ? "rgb(var(--k-primary))" : "rgb(var(--k-surface-3))" }} />}
            <Tag {...(s.onClick ? { type: "button" as const, onClick: () => !now && s.onClick?.() } : {})} aria-current={now ? "step" : undefined}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-2.5 sm:px-3.5 font-kid text-copy font-semibold transition-all ${
                now ? "bg-k-primary text-k-on-primary" : s.glow ? "bg-k-sun text-[#4a2e00] animate-pulse" : finished ? "bg-k-mint-soft text-k-mint-ink" : "text-k-ink hover:bg-k-surface-2"}`}
              style={now ? { boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" } : s.glow ? { boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-sun-lip))" } : undefined}>
              {Icon && <Icon className="h-4 w-4" strokeWidth={finished ? 3 : 2.4} />}
              <span className={now || s.glow ? "" : "hidden sm:inline"}>{s.label}</span>
            </Tag>
          </Fragment>
        );
      })}
    </nav>
  );
}
