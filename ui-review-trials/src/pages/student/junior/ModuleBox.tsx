// The pieces of the student home's course area (home/CourseHub), in every look:
// the lesson and experiment cards with their traffic-light status, the "Start
// here" module guide strip, and the course search. Each look adjusts their
// shapes and accents; the behaviour is shared.
import { motion } from "framer-motion";
import { ArrowRight, FlaskConical, Play, RotateCcw, Search, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { AI_TYPE } from "@/features/ai-guide/modules";
import { experimentStatus } from "@/features/ai-guide/progress";
import { AGENT, AgentAvatar } from "@/features/agent/agent";
import { hasMathLab } from "@/features/mathlab/data";
import { StatusPill, type Status } from "@/ui/junior/kit";
import { toneFor } from "@/ui/junior/Icon3D";
import { useMiddle, useSenior } from "@/theme/UiTheme";
import { TopicIcon, topicIcon, type Icon, type Tone } from "@/ui/junior/topicIcons";

/** Each module's colour is a token family in theme/junior.css; its cards pick from a few friendly hues. */
const CARD_TONES: Record<Tone, Tone[]> = {
  primary: ["primary", "sky", "coral", "sun", "mint"], teal: ["teal", "sky", "mint", "coral", "sun"],
  sky: ["sky", "primary", "teal"], coral: ["coral", "sun", "primary"], mint: ["mint", "teal", "sky"], sun: ["sun", "coral", "mint"],
};
const tone = (t: Tone, part: "" | "-soft" | "-lip" = "") => `rgb(var(--k-${t}${part}))`;
/** Text on a filled tone: dark on the mustard primary and the sun yellow, white on the others. */
const onTone = (t: string) => (t === "primary" || t === "sun" ? "rgb(var(--k-on-primary))" : "#fff");

// ── Cards ────────────────────────────────────────────────────────────────────

function Card({ t, icon, code, title, status, onOpen, corner, extra, label, index }: {
  t: Tone; icon: Icon; code?: string; title: string; status: Status; onOpen: () => void;
  /** A second action beside the play button (e.g. MathLab). */
  corner?: ReactNode; extra?: ReactNode; label: string; index: number;
}) {
  const verb = status === "completed" ? "Replay" : status === "in_progress" ? "Resume" : "Start";
  const it = toneFor(title, CARD_TONES[t]);
  const senior = useSenior();
  const middle = useMiddle();
  return (
    <motion.div role="button" tabIndex={0} aria-label={label} onClick={onOpen} style={senior || middle ? { ["--tone" as string]: `var(--k-${it})` } : undefined}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(0.02 * index, 0.24), duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={`k-card k-tile group relative flex h-full cursor-pointer flex-col overflow-hidden text-left ${senior ? "min-h-[164px] gap-2.5 !rounded-[14px] p-4" : middle ? "min-h-[172px] gap-3 !rounded-[16px] p-4" : "min-h-[176px] gap-3 !rounded-[24px] p-4"}`}>
      <div className="flex items-start justify-between gap-2">
        <TopicIcon icon={icon} tone={it} size={senior ? 44 : 54} className="k-tile-art" />
        <div className="flex flex-col items-end gap-1.5">
          {code && <span className={`rounded-full bg-k-surface-2 px-2.5 py-1 text-cap font-bold tracking-wide text-k-ink-soft ${senior ? "font-mono-s !rounded-[6px] !font-medium !tracking-normal" : middle ? "!rounded-[6px] border-[1.5px] border-[rgb(var(--m-line))] !bg-k-surface !font-extrabold !text-k-ink" : ""}`}>{code}</span>}
          {corner}
        </div>
      </div>
      <p title={title} className={`font-kid leading-snug text-k-ink line-clamp-3 ${senior ? "text-ui font-semibold" : middle ? "text-copy font-bold" : "text-copy font-semibold"}`}>{title}</p>
      {/* The footer sizes itself to the card (k-card-foot is a size container), so the
          "Start / Resume / Replay" word and the MathLab label only show when there is room. */}
      <div className="k-card-foot mt-auto flex items-center justify-between gap-2">
        <StatusPill status={status} />
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-k-ink">
          {extra && <span className="k-card-extra">{extra}</span>}
          {!extra && <span className="k-card-verb" aria-hidden="true">{verb}</span>}
          <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-110 ${senior ? "h-7 w-7 bg-k-ink text-k-surface" : middle ? "h-8 w-8 border-2 border-[rgb(var(--m-line))]" : "h-8 w-8 text-white"}`} style={{ background: senior ? undefined : tone(it), color: middle ? (it === "sun" ? "#181426" : onTone(it)) : onTone(it), boxShadow: `0 calc(3px * var(--k-lip)) 0 ${tone(it, "-lip")}` }}>
            {status === "completed" ? <RotateCcw className="h-3.5 w-3.5" strokeWidth={3} /> : <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />}
          </span>
        </span>
      </div>
    </motion.div>
  );
}

export function LessonCard({ id, code, unit, title, status, t, index }: { id: string; code: string; unit: string; title: string; status: Status; t: Tone; index: number }) {
  const navigate = useNavigate();
  const middle = useMiddle();
  const senior = useSenior();
  return (
    <Card t={t} icon={topicIcon(id, unit)} code={code} title={title} status={status} index={index}
      label={`${title} — ${status === "completed" ? "review" : status === "in_progress" ? "resume" : "start"}`}
      onOpen={() => navigate(`/student/ct/${id}`)}
      extra={hasMathLab(id) ? (
        <button type="button" onClick={(e) => { e.stopPropagation(); navigate(`/student/ct/${id}/mathlab`); }} onKeyDown={(e) => e.stopPropagation()}
          title="Practise in MathLab"
          className={`inline-flex h-8 min-w-8 items-center justify-center gap-1.5 border bg-k-sky-soft px-2 text-cap text-k-sky-ink transition-colors ${middle ? "rounded-[9px] border-2 border-[rgb(var(--m-line))] font-bold hover:bg-k-sky hover:text-white" : senior ? "rounded-[8px] border-k-sky/25 font-semibold hover:border-k-sky" : "rounded-full border-k-sky/30 font-bold hover:border-k-sky"}`}
          aria-label={`${title}: MathLab`}>
          <FlaskConical className="h-4 w-4 shrink-0" /><span className="k-card-lab">MathLab</span>
        </button>
      ) : undefined} />
  );
}

function TypeBadge({ type }: { type: "C" | "R" }) {
  const isC = type === "C";
  return (
    <span title={AI_TYPE[type].name}
      className={`inline-flex h-6 items-center rounded-full px-2.5 text-cap font-bold ${isC ? "bg-k-primary-soft text-k-primary-ink" : "bg-k-mint-soft text-k-mint-ink"}`}>
      {isC ? "Sort it" : "Predict"}
    </span>
  );
}

export function ExperimentCard({ id, title, type, t, index }: { id: string; title: string; type: "C" | "R"; t: Tone; index: number }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const status = experimentStatus(resolveStudentId(user), id);
  return (
    <Card t={t} icon={topicIcon(id, undefined, "experiment")} title={title} status={status} index={index} corner={<TypeBadge type={type} />}
      label={`${title} — ${AI_TYPE[type].name}`} onOpen={() => navigate(`/student/ai-explorer/${id}`)} />
  );
}

/** "Start here": the module's guide, as a wide strip above the cards. */
export function GuideStrip({ moduleKey, t, done }: { moduleKey: string; t: Tone; done: boolean }) {
  const navigate = useNavigate();
  const middle = useMiddle();
  if (useSenior()) return (
    <button type="button" onClick={() => navigate(`/student/guide/${moduleKey}`)} aria-label="Start here: the module guide"
      className="k-tile group relative mb-4 flex w-full items-center gap-3.5 overflow-hidden rounded-[16px] border border-k-border bg-k-surface p-3 pr-4 text-left"
      style={{ ["--tone" as string]: `var(--k-${t})` }}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px]" style={{ background: tone(t) }} />
      <span className="ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]" style={{ background: tone(t, "-soft") }}><AgentAvatar size={34} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="rounded-[6px] px-1.5 py-0.5 font-mono-s text-cap font-semibold uppercase tracking-[0.12em]" style={{ background: tone(t, "-soft"), color: tone(t, "-lip") }}>{done ? "Watched" : "Start here"}</span>
          <span className="font-kid text-copy font-semibold text-k-ink">Module guide</span>
        </span>
        <span className="mt-0.5 block truncate text-meta text-k-ink-soft">{AGENT.name} walks you through the module, then a warm-up quiz</span>
      </span>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-k-border text-k-ink-soft transition-colors group-hover:border-transparent group-hover:bg-k-ink group-hover:text-k-surface">
        <ArrowRight className="h-4 w-4" />
      </span>
    </button>
  );
  if (middle) return (
    <button type="button" onClick={() => navigate(`/student/guide/${moduleKey}`)} aria-label="Start here: the module guide"
      className="k-card k-tile group relative mb-5 flex w-full items-center gap-3.5 !rounded-[16px] p-3 pr-4 text-left">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border-2 border-[rgb(var(--m-line))]" style={{ background: tone(t, "-soft") }}><AgentAvatar size={36} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="m-sticker !px-1.5 !py-0 !text-cap uppercase tracking-[0.1em]" style={done ? { background: "rgb(var(--k-surface-2))", color: "rgb(var(--k-ink))" } : { background: "rgb(var(--m-lime))", color: "#181426" }}>{done ? "Watched" : "Start here"}</span>
          <span className="font-kid text-copy font-extrabold text-k-ink">Module guide</span>
        </span>
        <span className="mt-0.5 block truncate text-meta font-semibold text-k-ink-soft">{AGENT.name} walks you through the module, then a warm-up quiz</span>
      </span>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border-2 border-[rgb(var(--m-line))] bg-k-surface text-k-ink transition-colors group-hover:bg-[var(--hover)] group-hover:text-white" style={{ ["--hover" as string]: tone(t) }}>
        <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
      </span>
    </button>
  );
  return (
    <button type="button" onClick={() => navigate(`/student/guide/${moduleKey}`)} aria-label="Start here: the module guide"
      className="k-tile group mb-4 flex w-full items-center gap-4 rounded-[22px] border-2 p-3 pr-4 text-left"
      style={{ borderColor: `rgb(var(--k-${t}) / 0.3)`, background: `linear-gradient(100deg, rgb(var(--k-${t}-soft)) 0%, rgb(var(--k-surface)) 75%)` }}>
      <span className="relative shrink-0 rounded-[18px] bg-k-surface p-1.5" style={{ boxShadow: `0 4px 12px -8px ${tone(t)}` }}><AgentAvatar size={44} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="rounded-full px-2 py-0.5 text-cap font-bold uppercase tracking-wider" style={{ background: tone(t), color: onTone(t) }}>{done ? "Watched" : "Start here"}</span>
          <span className="font-kid font-semibold text-k-ink">Module guide</span>
        </span>
        <span className="mt-0.5 block truncate text-sm font-semibold text-k-ink-soft">{AGENT.name} explains it all, then a warm-up quiz</span>
      </span>
      <span className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold sm:inline-flex" style={{ color: tone(t, "-lip") }}>
        {done ? "Watch again" : "Watch first"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </button>
  );
}

// ── Search ───────────────────────────────────────────────────────────────────

/** Lower-case words, so "G6.2", "g6 2" and "fractions!" all compare fairly. */
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]+/g, " ").split(" ").filter(Boolean);

/** True when every word typed appears somewhere in the card's text. */
export function matches(query: string, text: string) {
  const q = words(query);
  if (q.length === 0) return true;
  const hay = words(text).join(" ");
  return q.every((w) => hay.includes(w));
}

export function SearchBox({ value, onChange, t, placeholder, found, hotkey }: { value: string; onChange: (v: string) => void; t: Tone; placeholder: string; found: number | null; hotkey?: boolean }) {
  // "/" to search is offered in the older students' looks (middle and senior).
  const isSenior = useSenior();
  const isMiddle = useMiddle();
  const senior = isSenior || isMiddle;
  const input = useRef<HTMLInputElement>(null);
  // "/" jumps to the first course's search, unless the student is already typing somewhere.
  useEffect(() => {
    if (!hotkey || !senior) return;
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || el?.closest("input, textarea, [contenteditable=true]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [hotkey, senior]);
  return (
    <div className="mb-4 flex items-center gap-3">
      <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl border-2 border-k-border bg-k-surface px-3.5 transition-all focus-within:shadow-[0_0_0_4px_rgb(var(--k-primary)/0.12)]"
        style={{ ["--tw-ring-color" as string]: tone(t) }}
        onFocus={(e) => (e.currentTarget.style.borderColor = tone(t))} onBlur={(e) => (e.currentTarget.style.borderColor = "")}>
        <Search className="h-[18px] w-[18px] shrink-0" style={{ color: tone(t, "-lip") }} />
        <input ref={input} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
          onKeyDown={(e) => { if (e.key === "Escape") onChange(""); }}
          className="h-full min-w-0 flex-1 bg-transparent text-copy font-medium text-k-ink outline-none placeholder:text-k-ink-faint [&::-webkit-search-cancel-button]:hidden" />
        {!value && hotkey && senior && <span className="s-kbd hidden sm:inline-flex" aria-hidden="true">/</span>}
        {value && (
          <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-k-surface-2 text-k-ink-soft hover:text-k-ink">
            <X className="h-4 w-4" />
          </button>
        )}
      </label>
      {found !== null && <span className="shrink-0 text-sm font-semibold text-k-ink-soft" aria-live="polite">{found} found</span>}
    </div>
  );
}
