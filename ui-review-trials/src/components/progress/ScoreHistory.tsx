// "My scores": a student's own history across everything — every quiz attempt
// (with the answers they gave), each lesson's status, MathLab progress and
// quiz best / last score, and their AI Explorer experiments. Read from the
// same record teachers and parents see (/ct/students/{id}, which a student may
// read for themselves). Uses the shared k-* tokens, so it fits both looks.
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, Check, ChevronDown, FlaskConical, ListChecks, Microscope, Target, Trophy, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getStudentProgressDetail, type CtProgressRow, type StudentDetail } from "@/api/portal";
import { timeAgo } from "@/components/rai/ui";
import { AI_EXPLORER_MODULES } from "@/features/ai-guide/modules";
import { experimentStatus } from "@/features/ai-guide/progress";
import { CT_LESSON_BY_ID } from "@/features/ct/catalog";
import { STATUS_LIGHT, type Status } from "@/ui/junior/kit";
import { hasMathLab } from "@/features/mathlab/data";

const lessonTitle = (id: string) => CT_LESSON_BY_ID[id]?.title ?? id;
const toneFor = (pct: number) => (pct >= 0.8 ? "mint" : pct >= 0.5 ? "sun" : "coral");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

function Light({ status }: { status: Status }) {
  const s = STATUS_LIGHT[status];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold"
      style={{ background: `rgb(var(--k-${s.tone}-soft))`, color: s.tone === "sun" ? "rgb(var(--k-sun-ink))" : `rgb(var(--k-${s.tone}-ink))` }}>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: `rgb(var(--k-${s.tone}))` }} />{s.label}
    </span>
  );
}

function ScoreBar({ score, total }: { score: number; total: number }) {
  const pct = total ? score / total : 0;
  const t = toneFor(pct);
  return (
    <span className="flex items-center gap-2">
      <span className="h-2.5 w-20 overflow-hidden rounded-full bg-k-surface-3 sm:w-28">
        <span className="block h-full rounded-full" style={{ width: `${Math.round(pct * 100)}%`, background: `rgb(var(--k-${t}))` }} />
      </span>
      <span className="w-10 text-right font-kid font-semibold tabular-nums text-k-ink">{score}/{total}</span>
    </span>
  );
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof Trophy; label: string; value: string | number; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[20px] border-2 border-k-border bg-k-surface-2 px-3.5 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]" style={{ background: `rgb(var(--k-${tone}))`, boxShadow: `0 calc(3px * var(--k-lip)) 0 rgb(var(--k-${tone}-lip))` }}>
        <Icon className="h-5 w-5" style={{ color: tone === "sun" ? "#5a3b00" : "#fff" }} strokeWidth={2.5} />
      </span>
      <span className="min-w-0">
        <span className="block font-kid text-2xl font-bold leading-none tabular-nums text-k-ink">{value}</span>
        <span className="mt-1 block text-xs font-extrabold text-k-ink-soft">{label}</span>
      </span>
    </div>
  );
}

type Tab = "quizzes" | "lessons" | "ai";

export function ScoreHistory({ studentId }: { studentId: string }) {
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("quizzes");
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    setFailed(false);
    getStudentProgressDetail(studentId).then(setDetail).catch(() => setFailed(true));
  }, [studentId]);

  const attempts = useMemo(() => [...(detail?.quiz_attempts ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)), [detail]);
  const lessons = useMemo(() => [...(detail?.ct_progress ?? [])].sort((a, b) => b.updated_at.localeCompare(a.updated_at)), [detail]);
  const experiments = useMemo(() => AI_EXPLORER_MODULES.map((m) => ({ ...m, status: experimentStatus(studentId, m.id) as Status }))
    .filter((m) => m.status !== "not_started"), [studentId]);
  const best = attempts.reduce((b, a) => Math.max(b, a.total ? a.score / a.total : 0), 0);

  const tabs: { id: Tab; label: string; icon: typeof Trophy; count: number }[] = [
    { id: "quizzes", label: "Quizzes", icon: ListChecks, count: attempts.length },
    { id: "lessons", label: "Lessons", icon: BookOpenCheck, count: lessons.length },
    { id: "ai", label: "AI Explorer", icon: Microscope, count: experiments.length },
  ];

  return (
    <section className="rounded-[28px] border-2 border-k-border bg-k-surface p-5 text-k-ink sm:p-7" style={{ boxShadow: "var(--k-card-shadow)" }} aria-labelledby="scores-title">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="scores-title" className="font-kid text-2xl font-semibold">My scores</h2>
          <p className="font-bold text-k-ink-soft">Everything you have done so far, newest first.</p>
        </div>
      </div>

      {failed && <p className="rounded-2xl bg-k-coral-soft px-4 py-3 font-bold text-k-coral-ink">We couldn't load your scores right now. Please try again in a moment.</p>}
      {!detail && !failed && <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-[20px] bg-k-surface-2" />)}</div>}

      {detail && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat icon={Target} label="Quiz average" value={detail.quiz_average === null ? "—" : `${detail.quiz_average}%`} tone="primary" />
            <Stat icon={ListChecks} label="Quizzes taken" value={detail.quizzes_taken} tone="sky" />
            <Stat icon={Trophy} label="Best score" value={attempts.length ? `${Math.round(best * 100)}%` : "—"} tone="sun" />
            <Stat icon={BookOpenCheck} label="Lessons completed" value={detail.lessons_completed} tone="mint" />
            <Stat icon={FlaskConical} label="Graphs solved" value={detail.mathlab_solved} tone="teal" />
          </div>

          <div className="mt-6 flex gap-1.5 overflow-x-auto rounded-full bg-k-surface-2 p-1.5" role="tablist" aria-label="Score history">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className="relative flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 font-kid font-semibold">
                {tab === t.id && <motion.span layoutId="score-tab" className="absolute inset-0 rounded-full bg-k-primary" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <t.icon className={`relative h-4 w-4 ${tab === t.id ? "text-white" : "text-k-primary-ink"}`} />
                <span className={`relative ${tab === t.id ? "text-white" : "text-k-ink"}`}>{t.label}</span>
                <span className={`relative rounded-full px-1.5 text-xs font-extrabold ${tab === t.id ? "bg-white/25 text-white" : "bg-k-surface-3 text-k-ink-soft"}`}>{t.count}</span>
              </button>
            ))}
          </div>

          <div className="mt-4">
            {tab === "quizzes" && (attempts.length === 0 ? (
              <p className="py-8 text-center font-bold text-k-ink-soft">No quizzes yet. Finish a lesson and take its quiz to see your scores here.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {attempts.map((a) => {
                  const isOpen = open === a.id;
                  const row = lessons.find((l) => l.capsule_id === a.capsule_id);
                  return (
                    <li key={a.id} className="rounded-[20px] border-2 border-k-border bg-k-surface-2">
                      <button type="button" onClick={() => setOpen(isOpen ? null : a.id)} disabled={a.answers.length === 0} aria-expanded={a.answers.length ? isOpen : undefined}
                        className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-left">
                        <span className="min-w-0 flex-1 basis-48">
                          <span className="block truncate font-bold text-k-ink">{lessonTitle(a.capsule_id)}</span>
                          <span className="block text-xs font-bold text-k-ink-faint">{day(a.created_at)} · {timeAgo(a.created_at)}{row?.quiz_best_score != null && row.quiz_total ? ` · best ${row.quiz_best_score}/${row.quiz_total}` : ""}</span>
                        </span>
                        <ScoreBar score={a.score} total={a.total} />
                        {a.answers.length > 0 && <ChevronDown className={`h-4 w-4 text-k-ink-faint transition-transform ${isOpen ? "rotate-180" : ""}`} />}
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.ol className="flex flex-col gap-2 overflow-hidden px-4 pb-4" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}>
                            {a.answers.map((ans, i) => (
                              <li key={i} className={`flex gap-2.5 rounded-2xl p-3 text-sm ${ans.is_correct ? "bg-k-mint-soft" : "bg-k-coral-soft"}`}>
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${ans.is_correct ? "bg-k-mint" : "bg-k-coral"}`}>
                                  {ans.is_correct ? <Check className="h-3.5 w-3.5" strokeWidth={3.4} /> : <X className="h-3.5 w-3.5" strokeWidth={3.4} />}
                                </span>
                                <span className="min-w-0">
                                  <span className="block font-bold text-k-ink">{i + 1}. {ans.question}</span>
                                  <span className={`block font-bold ${ans.is_correct ? "text-k-mint-ink" : "text-k-coral-ink"}`}>
                                    You chose: {ans.selected ?? "—"}{ans.is_correct ? "" : ` · Correct: ${ans.correct_answer}`}
                                  </span>
                                </span>
                              </li>
                            ))}
                          </motion.ol>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            ))}

            {tab === "lessons" && (lessons.length === 0 ? (
              <p className="py-8 text-center font-bold text-k-ink-soft">No lessons opened yet. Your lessons appear here as soon as you start one.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {lessons.map((l: CtProgressRow) => (
                  <li key={l.capsule_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[20px] border-2 border-k-border bg-k-surface-2 px-4 py-3">
                    <span className="min-w-0 flex-1 basis-52">
                      <span className="block truncate font-bold text-k-ink"><span className="text-k-ink-faint">{l.capsule_id}</span> {lessonTitle(l.capsule_id)}</span>
                      <span className="block text-xs font-bold text-k-ink-faint">Updated {timeAgo(l.updated_at)}</span>
                    </span>
                    <Light status={l.lesson_status} />
                    <span className="flex items-center gap-1.5 text-sm font-bold text-k-ink-soft" title="MathLab">
                      <FlaskConical className="h-4 w-4 text-k-teal" />
                      {l.mathlab_total > 0 ? <ScoreBar score={l.mathlab_solved} total={l.mathlab_total} /> : <span>{hasMathLab(l.capsule_id) ? "MathLab not started" : "No MathLab"}</span>}
                    </span>
                    <span className="text-sm font-bold text-k-ink-soft" title="Quiz">
                      {l.quiz_total
                        ? <>Quiz best <b className="text-k-ink">{l.quiz_best_score}/{l.quiz_total}</b> · last <b className="text-k-ink">{l.quiz_last_score}/{l.quiz_total}</b> · {l.quiz_attempts} {l.quiz_attempts === 1 ? "try" : "tries"}</>
                        : "No quiz yet"}
                    </span>
                  </li>
                ))}
              </ul>
            ))}

            {tab === "ai" && (experiments.length === 0 ? (
              <p className="py-8 text-center font-bold text-k-ink-soft">No AI Explorer experiments yet. Try one from your home page!</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {experiments.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 rounded-[20px] border-2 border-k-border bg-k-surface-2 px-4 py-3">
                    <span className="min-w-0 truncate font-bold text-k-ink">{e.title}</span>
                    <Light status={e.status} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
