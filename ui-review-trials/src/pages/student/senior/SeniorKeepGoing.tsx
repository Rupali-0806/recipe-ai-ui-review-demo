// Every look's Keep going box — Senior's dark "studio" panel, and the same layout in light colours for the other looks (theme/studio.css). Senior's panel is
// deep graphite lit by an indigo/teal glow over a fine grid — with the
// greeting, the next lesson as a frosted card (its steps ticked off and the
// button to the next one), the numbers at a glance and a link to My progress,
// and Rio standing on a holographic base. Used by home/HomePage in place of the
// light Keep going box when the senior look is on.
import { motion } from "framer-motion";
import { Award, BarChart3, Check, ChevronRight, Flame, Play, Sparkles, Trophy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AGENT } from "@/features/agent/agent";
import type { NextUp } from "@/pages/student/home/useHomeData";
import { nextStepAction, useLessonSteps } from "@/pages/student/home/useLessonSteps";
import { Ring, useMyStats } from "@/ui/junior/kit";
import { Rio } from "@/ui/junior/Rio";
import { topicIcon } from "@/ui/junior/topicIcons";
import { HoloBase } from "@/ui/senior/HoloBase";
import { useSenior } from "@/theme/UiTheme";
import { useBadgeCounts } from "@/ui/StudentFrame";

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now;
}

function useIsSmall() {
  const q = "(max-width: 639px)";
  const [small, setSmall] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const on = () => setSmall(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []);
  return small;
}

/** One number at a glance, as a link to the page it belongs to (a right arrow shows it opens). */
function Metric({ icon, value, label, to }: { icon: ReactNode; value: string; label: string; to: string }) {
  return (
    <Link to={to} aria-label={`${value} ${label} — open`}
      className="s-metric group -mx-2 flex items-center gap-2.5 rounded-[14px] px-2 py-1.5 transition-colors hover:bg-white/10">
      {icon}
      <span className="leading-none">
        <span className="block font-mono-s text-copy-lg font-semibold tabular-nums text-k-ink">{value}</span>
        <span className="mt-1 block text-cap font-medium uppercase tracking-[0.1em] text-k-ink-faint">{label}</span>
      </span>
      <ChevronRight className="h-4 w-4 text-k-ink-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

/** The next lesson or experiment as a frosted card: icon, module, title, its stages, and the button. */
function UpNext({ next, onGo }: { next: NextUp; onGo: (to: string) => void }) {
  const lesson = next.kind === "lesson";
  const icon = topicIcon(next.id, next.unit, lesson ? undefined : "experiment");
  const I = icon;
  const tone = lesson ? "primary" : "teal";
  // Each step ticks off when it is finished; the button goes to the step that is next.
  const progress = useLessonSteps(next);
  const go = nextStepAction(next, progress);
  const steps: { label: string; done: boolean; now: boolean }[] = !progress ? [{ label: "Hands-on AI experiment", done: false, now: true }] : [
    { label: "Explanation", done: progress.watched, now: progress.now === "watch" },
    ...(progress.lab ? [{ label: "MathLab", done: progress.labDone, now: progress.now === "lab" }] : []),
    { label: "Quiz", done: progress.quizDone, now: progress.now === "quiz" },
  ];
  return (
    <div className="s-glass-dark mt-4 flex max-w-[680px] flex-col gap-4 rounded-[18px] p-3.5 sm:flex-row sm:items-center sm:p-4">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px]"
          style={{ background: `linear-gradient(145deg, rgb(var(--k-${tone})), rgb(var(--k-${tone}-lip)))`, boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.25), 0 10px 24px -10px rgb(var(--k-${tone}))` }}>
          <I weight="duotone" size={30} color="#ffffff" />
        </span>
        <div className="min-w-0">
          <p className="font-mono-s text-cap font-medium uppercase tracking-[0.16em] text-k-ink-faint">{next.resume ? "Continue" : "Up next"} · {next.module}</p>
          <p className="truncate font-kid text-lead font-semibold leading-snug text-k-ink">{next.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs">
            {steps.map((st, i) => (
              <span key={st.label} className="inline-flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="h-3 w-3 text-k-ink-faint" />}
                <span className={`inline-flex items-center gap-1 ${st.done ? "text-[#8ff0dc]" : st.now ? "font-semibold text-k-ink" : "text-k-ink-soft"}`}>
                  {st.done && <Check className="h-3 w-3" strokeWidth={3} />}{st.label}
                </span>
              </span>
            ))}
          </p>
        </div>
      </div>
      <button type="button" className="k-btn k-btn-white shrink-0" onClick={() => onGo(go.to)}>
        <go.icon className={`h-4 w-4 ${go.icon === Play ? "fill-current" : ""}`} />{go.label}
      </button>
    </div>
  );
}

export function SeniorKeepGoing({ name, next, done, total }: { name: string; next: NextUp | null; done: number; total: number }) {
  const navigate = useNavigate();
  const now = useNow();
  const stats = useMyStats();
  const badges = useBadgeCounts();
  const small = useIsSmall();
  const h = now.getHours();
  const hello = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const [mood, setMood] = useState<"wave" | "idle" | "cheer">("wave");
  useEffect(() => { const t = setTimeout(() => setMood("idle"), 2600); return () => clearTimeout(t); }, []);
  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const date = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const rio = small ? 120 : 160;
  // Senior's panel is dark (Rio lit for night); the other looks use a light panel (theme/studio.css).
  const senior = useSenior();

  return (
    <motion.section aria-label="Keep going" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="s-studio overflow-hidden rounded-[28px] px-6 py-5 sm:px-9 sm:py-6">
      <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          {/* The greeting with a live clock beside it (no box): the time large, the day and date beside it. */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <h1 className="font-kid text-h3 font-semibold leading-[1.08] sm:text-h2">
              {hello}, <span className="s-sheen">{name}</span>
            </h1>
            <p className="inline-flex items-center gap-3" role="timer" aria-label={`${time}, ${date}`}>
              <span className="font-mono-s text-h5 font-semibold leading-none tabular-nums text-k-ink sm:text-h4">{time}</span>
              <span aria-hidden="true" className="h-7 w-px bg-k-border" />
              <span className="text-cap font-medium leading-tight text-k-ink-soft">{date.split(", ")[0]}<br />{date.split(", ").slice(1).join(", ")}</span>
            </p>
          </div>

          {/* Up next: what it is, what it includes, and the button to go */}
          {next ? <UpNext next={next} onGo={(to) => navigate(to)} /> : (
            <p className="s-glass-dark mt-6 inline-flex rounded-[14px] px-4 py-3 text-sm text-k-ink-soft">You have finished everything here. Replay any lesson below to sharpen your scores.</p>
          )}

          {/* At a glance */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {total > 0 && (
              <Metric icon={<Ring value={done} max={total} size={30} stroke={4} color="143 240 220" />} value={`${done}/${total}`} label="done" to="/student/progress" />
            )}
            {stats && <Metric icon={<span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[rgb(244_63_94/0.16)]"><Flame className="h-4 w-4 text-[#fb7185]" /></span>} value={`${stats.streak_days}`} label="day streak" to="/student/progress" />}
            {stats && <Metric icon={<span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[rgb(245_166_35/0.16)]"><Sparkles className="h-4 w-4 text-[#fbbf24]" /></span>} value={stats.xp_total.toLocaleString()} label="XP" to="/student/progress" />}
            {stats && <Metric icon={<span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[rgb(150_142_255/0.18)]"><Trophy className="h-4 w-4 text-[#b4aeff]" /></span>} value={`${stats.level}`} label="level" to="/student/progress" />}
            <Metric icon={<span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[rgb(91_110_232/0.18)]"><Award className="h-4 w-4 text-[#9aa8ff]" /></span>}
              value={`${badges?.earned ?? 0}${badges?.ready ? ` (+${badges.ready})` : ""}`} label={badges?.ready ? "badges · collect" : "badges"} to="/student/badges" />
          </div>
          <Link to="/student/progress" className="s-glass-dark mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-k-ink transition-colors hover:text-white">
            <BarChart3 className="h-4 w-4 text-[#8ff0dc]" /> My progress <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative mx-auto -my-4 md:my-[-16px]" onMouseEnter={() => setMood("cheer")} onMouseLeave={() => setMood("idle")}>
          <div className="absolute -left-32 top-4 hidden lg:block">
            <div className="s-glass-dark relative rounded-[14px] rounded-br-[4px] px-3.5 py-2 text-sm font-medium text-k-ink">
              {mood === "cheer" ? "Let’s get into it." : `Hi, I’m ${AGENT.name}.`}
            </div>
          </div>
          {/* Rio's feet sit ~90% down the canvas; the disc's centre goes there. */}
          <HoloBase width={rio * 0.95} top={rio * 0.9 - rio * 0.95 * 0.17} />
          <div className="relative"><Rio mood={mood} size={rio} dark={senior || undefined} /></div>
        </div>
      </div>
    </motion.section>
  );
}
