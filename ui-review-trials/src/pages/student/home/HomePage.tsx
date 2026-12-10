// The student home, the same layout in every look (junior, middle, senior,
// pastel); the look only changes colours, type, box edges and the backdrop:
//   Hello       the student's name and today's date, with a small Rio waving;
//   Keep going  a compact box: the lesson to do now with its steps (watch,
//               MathLab, quiz) as small ticked pills and one button to the next
//               step on the left; on the right a My progress card (a ring with
//               the share done, XP, streak) that opens the progress page.
//               Senior keeps its dark studio panel (senior/SeniorKeepGoing).
//   My courses  one box with a switch between Computational Thinking and AI
//               Explorer, a search, and chapters that open into their topics.
// Navigation lives in the frame's top right (ui/StudentFrame).
import { motion } from "framer-motion";
import { Check, ChevronRight, Flame, FlaskConical, ListChecks, Play, Sparkles, Trophy, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TeacherNotes } from "@/components/student/TeacherNotes";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { useUiTheme, type UiKind } from "@/theme/UiTheme";
import { Ring, useMyStats } from "@/ui/junior/kit";
import { Rio } from "@/ui/junior/Rio";
import { StudentPage } from "@/ui/StudentPage";
import { SeniorKeepGoing } from "@/pages/student/senior/SeniorKeepGoing";
import { CoursePicker } from "./CoursePicker";
import { useHomeData, type HomeData, type NextUp } from "./useHomeData";
import { nextStepAction, useLessonSteps } from "./useLessonSteps";

const gradeOf = (id: string) => Number(id.match(/^G(\d+)/)?.[1] ?? 0);

/** Each look's box frame (the same as the course box). */
const FRAME: Record<UiKind, { className: string; style?: CSSProperties }> = {
  junior: { className: "k-card !rounded-[28px]" },
  middle: { className: "border-[2.5px] border-[rgb(var(--m-line))] bg-k-surface", style: { borderRadius: 24, boxShadow: "7px 7px 0 rgb(var(--m-shadow))" } },
  senior: { className: "rounded-[24px] border border-k-border bg-k-surface/90 backdrop-blur-xl", style: { boxShadow: "var(--k-card-shadow)" } },
};

type StepState = "done" | "now" | "later";

/** One step as a small pill: a tick when done, highlighted when it is next. */
function Step({ icon: I, label, sub, state }: { icon: LucideIcon; label: string; sub?: string; state: StepState }) {
  return (
    <li aria-current={state === "now" ? "step" : undefined}
      className={`inline-flex h-10 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-ui font-semibold ${state === "now" ? "bg-k-primary-soft text-k-ink" : state === "done" ? "bg-k-mint-soft text-k-mint-ink" : "bg-k-surface-2 text-k-ink-soft"}`}
      style={state === "now" ? { boxShadow: "inset 0 0 0 1.5px rgb(var(--k-primary))" } : undefined}>
      <span className={`flex h-7 w-7 items-center justify-center rounded-full ${state === "done" ? "bg-k-mint text-k-on-primary" : state === "now" ? "bg-k-primary text-k-on-primary" : "bg-k-surface text-k-ink-soft"}`}>
        {state === "done" ? <Check className="h-4 w-4" strokeWidth={3.2} /> : <I className="h-4 w-4" />}
      </span>
      {label}{sub && <span className="font-medium text-k-ink-soft">· {sub}</span>}
    </li>
  );
}

/** My progress, on the right of the Keep going box: how much is done, XP and streak, and the way to the full page. */
function ProgressCard({ d }: { d: HomeData }) {
  const stats = useMyStats();
  const pct = d.total ? Math.round((100 * d.done) / d.total) : 0;
  return (
    <Link to="/student/progress" aria-label={`My progress: ${d.done} of ${d.total} done. Open My progress`}
      className="group flex items-center gap-4 rounded-[22px] bg-k-surface-2 p-4 transition-colors hover:bg-k-surface-3 md:w-[280px] md:flex-col md:items-stretch md:gap-3">
      <div className="flex items-center gap-3.5">
        <Ring value={d.done} max={d.total} size={64} stroke={7} color="var(--k-mint)">
          <span className="font-kid text-copy font-bold text-k-ink">{pct}%</span>
        </Ring>
        <div className="min-w-0">
          <p className="font-kid text-copy-lg font-bold text-k-ink">My progress</p>
          <p className="text-meta font-semibold text-k-ink-soft"><b className="text-k-ink">{d.done}</b> of {d.total} done</p>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2 md:ml-0">
        {stats && (
          <>
            <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-k-surface px-3 text-meta font-semibold text-k-ink-soft">
              <Sparkles className="h-4 w-4 text-k-sun-ink" /><b className="text-k-ink">{stats.xp_total.toLocaleString()}</b> XP
            </span>
            <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-k-surface px-3 text-meta font-semibold text-k-ink-soft">
              <Flame className="h-4 w-4 text-k-coral" /><b className="text-k-ink">{stats.streak_days}</b> days
            </span>
          </>
        )}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-k-surface text-k-primary-ink transition-transform group-hover:translate-x-0.5 md:hidden"><ChevronRight className="h-5 w-5" /></span>
      </div>
      <span className="hidden items-center justify-center gap-1 text-meta font-bold text-k-primary-ink md:flex">See my progress <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
    </Link>
  );
}

function KeepGoing({ next, d }: { next: NextUp | null; d: HomeData }) {
  const navigate = useNavigate();
  const { kind: k } = useUiTheme();
  const frame = FRAME[k ?? "junior"];
  const steps = useLessonSteps(next);
  const stateOf = (key: "watch" | "lab" | "quiz", done: boolean): StepState => (done ? "done" : steps?.now === key ? "now" : "later");
  const go = next ? nextStepAction(next, steps) : null;

  return (
    <motion.section aria-label="Keep going" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={`p-4 sm:p-5 ${frame.className}`} style={frame.style}>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 flex-1 md:pl-1">
          {next && go ? (
            <>
              <p className="text-meta font-bold uppercase tracking-[0.08em] text-k-primary-ink">{next.resume ? "Keep going" : "Your next lesson"}</p>
              <h2 className="mt-1 truncate font-kid text-h5 font-bold leading-tight text-k-ink sm:text-h4">{next.title}</h2>
              <p className="mt-0.5 text-ui font-semibold text-k-ink-soft">{next.kind === "lesson" ? `Grade ${gradeOf(next.id)} · ${next.unit}` : "AI Explorer · a hands-on experiment"}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button type="button" className="k-btn" onClick={() => navigate(go.to)}>
                  <go.icon className={`h-5 w-5 ${go.icon === Play ? "fill-current" : ""}`} />{go.label}
                </button>
                {steps && (
                  <ol className="flex flex-wrap items-center gap-2" aria-label="Steps in this lesson">
                    <Step icon={Play} label="Watch" state={stateOf("watch", steps.watched)} />
                    {steps.lab && <Step icon={FlaskConical} label="MathLab" sub={steps.labTotal ? `${Math.min(steps.solved, steps.labTotal)}/${steps.labTotal}` : undefined} state={stateOf("lab", steps.labDone)} />}
                    <Step icon={ListChecks} label="Quiz" state={stateOf("quiz", steps.quizDone)} />
                  </ol>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="inline-flex items-center gap-2 rounded-full bg-k-mint-soft px-3 py-1 text-meta font-bold text-k-mint-ink"><Trophy className="h-4 w-4" /> All done</p>
              <h2 className="mt-2 font-kid text-h5 font-bold leading-tight text-k-ink">You finished everything here!</h2>
              <p className="mt-1 text-copy font-semibold text-k-ink-soft">Play any lesson again to beat your best score.</p>
            </>
          )}
        </div>
        <ProgressCard d={d} />
      </div>
    </motion.section>
  );
}

export function HomePage() {
  const d = useHomeData();
  // The studio Keep going panel is now every look's layout; the compact box below stays as the fallback for the classic look.
  const studio = useUiTheme().kind != null;
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  return (
    <StudentPage wide bar={<TeacherNotes />}>
      {/* The first-time tour of this layout (shown once; also on the other student pages). */}
      <OnboardingModal />
      <div className="flex min-w-0 flex-col gap-5">
        {/* Every look uses the studio panel (greeting included), in its own colours (theme/studio.css). */}
        {studio ? <SeniorKeepGoing name={d.first} next={d.next} done={d.done} total={d.total} /> : (
          <>
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-copy font-semibold text-k-ink-soft">{date}</p>
                <h1 className="font-kid text-h3 font-bold leading-tight text-k-ink sm:text-h3">Hi, {d.first}!</h1>
              </div>
              <div aria-hidden="true" className="-my-4 shrink-0"><Rio mood="wave" size={96} /></div>
            </div>
            <KeepGoing next={d.next} d={d} />
          </>
        )}
        <CoursePicker d={d} />
      </div>
    </StudentPage>
  );
}
