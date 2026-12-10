// One student's learning, as teachers, parents and admins see it: headline
// numbers, every Computational Thinking lesson grouped by unit (lesson →
// MathLab → quiz), recent quiz attempts with the answers given, and the
// teacher's comments.
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenCheck, CheckCircle2, ChevronDown, CircleDashed, Clock3, Flame, FlaskConical, ListChecks,
  MessageSquareText, Sparkles, Star, Trophy,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import type { CtProgressRow, StudentDetail } from "@/api/portal";
import { CT_LESSONS, CT_LESSON_BY_ID, ctUnits } from "@/features/ct/catalog";
import { Avatar, GlassPanel, Meter, Pill, RAI, SectionTitle, Tile, timeAgo } from "./ui";

export function lessonTitle(id: string) {
  return CT_LESSON_BY_ID[id]?.title ?? id;
}

function QuizPill({ row }: { row?: CtProgressRow }) {
  if (!row || row.quiz_best_score === null || !row.quiz_total) return <Pill tone="grey">Quiz —</Pill>;
  const pct = row.quiz_best_score / row.quiz_total;
  return <Pill tone={pct >= 0.8 ? "mint" : pct >= 0.5 ? "amber" : "blush"}>Quiz {row.quiz_best_score}/{row.quiz_total}</Pill>;
}

function LessonState({ row }: { row?: CtProgressRow }) {
  const s = row?.lesson_status ?? "not_started";
  if (s === "completed") return <Pill tone="violet"><CheckCircle2 className="w-3.5 h-3.5" /> Lesson done</Pill>;
  if (s === "in_progress") return <Pill tone="amber"><Clock3 className="w-3.5 h-3.5" /> In progress</Pill>;
  return <Pill tone="grey"><CircleDashed className="w-3.5 h-3.5" /> Not started</Pill>;
}

export function StudentProgressView({ detail, commentBox, headerActions }: {
  detail: StudentDetail;
  /** Teachers get a composer above the comment list. */
  commentBox?: ReactNode;
  headerActions?: ReactNode;
}) {
  const [showAll, setShowAll] = useState(false);
  const [openAttempt, setOpenAttempt] = useState<string | null>(null);
  const byId = useMemo(() => Object.fromEntries(detail.ct_progress.map((r) => [r.capsule_id, r])), [detail]);
  const units = useMemo(() => ctUnits().map((u) => ({
    ...u,
    rows: u.lessons.map((l) => ({ lesson: l, row: byId[l.id] as CtProgressRow | undefined })),
  })), [byId]);
  const active = units.filter((u) => u.rows.some((r) => r.row));
  const shown = showAll ? units : active;
  const pctLessons = Math.round((100 * detail.lessons_completed) / CT_LESSONS.length);

  return (
    <div className="flex flex-col gap-5">
      <GlassPanel>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={detail.full_name} size={56} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-extrabold truncate" style={{ color: RAI.ink }}>{detail.full_name}</h2>
            <p className="text-sm font-semibold" style={{ color: RAI.inkSoft }}>
              @{detail.username}{detail.class_name ? ` · ${detail.class_name}` : " · no class yet"}
              {detail.teacher_name ? ` · ${detail.teacher_name}` : ""}
            </p>
            <p className="text-xs mt-0.5" style={{ color: RAI.inkSoft }}>Last active {timeAgo(detail.last_active)}</p>
          </div>
          {headerActions && <div className="flex flex-wrap gap-2">{headerActions}</div>}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5">
          {[
            { icon: Star, label: "Level", value: detail.level, tint: RAI.violet },
            { icon: Sparkles, label: "XP", value: detail.xp_total.toLocaleString(), tint: RAI.blue },
            { icon: Flame, label: "Day streak", value: detail.streak_days, tint: RAI.peachInk },
            { icon: BookOpenCheck, label: "Lessons done", value: `${detail.lessons_completed}/${CT_LESSONS.length}`, tint: RAI.navy },
            { icon: FlaskConical, label: "Graphs solved", value: detail.mathlab_solved, tint: "#3f8a80" },
            { icon: Trophy, label: "Quiz average", value: detail.quiz_average === null ? "—" : `${detail.quiz_average}%`, tint: RAI.amberInk },
          ].map((s) => (
            <Tile key={s.label} className="!p-3">
              <s.icon className="w-4 h-4" style={{ color: s.tint }} />
              <p className="font-display text-xl font-extrabold mt-1.5 leading-none" style={{ color: RAI.ink }}>{s.value}</p>
              <p className="text-cap font-bold mt-1" style={{ color: RAI.inkSoft }}>{s.label}</p>
            </Tile>
          ))}
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs font-bold mb-1.5" style={{ color: RAI.inkSoft }}>
            <span>Computational Thinking journey</span><span>{pctLessons}%</span>
          </div>
          <Meter value={detail.lessons_completed} max={CT_LESSONS.length} color={RAI.gradientViolet} />
        </div>
      </GlassPanel>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <GlassPanel delay={0.05}>
          <SectionTitle icon={BookOpenCheck} title="Lessons, MathLab and quizzes"
            subtitle={active.length ? `${detail.lessons_started} lesson${detail.lessons_started === 1 ? "" : "s"} started` : "Nothing started yet"}
            action={
              <button type="button" onClick={() => setShowAll((v) => !v)} aria-pressed={showAll} className="text-xs font-extrabold underline" style={{ color: RAI.blue }}>
                {showAll ? "Only started units" : "Show all units"}
              </button>
            } />
          {shown.length === 0 && (
            <p className="text-sm py-6 text-center" style={{ color: RAI.inkSoft }}>
              No Computational Thinking lessons opened yet. Progress appears here as soon as a lesson starts.
            </p>
          )}
          <div className="flex flex-col gap-4">
            {shown.map((u) => (
              <div key={u.key}>
                <p className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: RAI.violet }}>{u.key}</p>
                <div className="flex flex-col gap-2">
                  {u.rows.map(({ lesson, row }) => (
                    <Tile key={lesson.id} className="!p-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>
                          <span style={{ color: RAI.inkSoft }}>{lesson.id}</span> {lesson.title}
                        </p>
                        {row?.updated_at && <p className="text-cap" style={{ color: RAI.inkSoft }}>Updated {timeAgo(row.updated_at)}</p>}
                      </div>
                      <LessonState row={row} />
                      {row && row.mathlab_total > 0
                        ? <Pill tone="blue"><FlaskConical className="w-3.5 h-3.5" /> {row.mathlab_solved}/{row.mathlab_total}</Pill>
                        : <Pill tone="grey"><FlaskConical className="w-3.5 h-3.5" /> —</Pill>}
                      <QuizPill row={row} />
                    </Tile>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>

        <div className="flex flex-col gap-5">
          <GlassPanel delay={0.1}>
            <SectionTitle icon={MessageSquareText} title="Teacher comments" subtitle={`${detail.comments.length} comment${detail.comments.length === 1 ? "" : "s"}`} />
            {commentBox}
            <div className="flex flex-col gap-2.5 mt-1">
              {detail.comments.length === 0 && <p className="text-sm" style={{ color: RAI.inkSoft }}>No comments yet.</p>}
              {detail.comments.map((c) => (
                <motion.div key={c.id} className="rounded-2xl p-3.5 border" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Avatar name={c.teacher_name} size={24} />
                    <span className="text-xs font-extrabold" style={{ color: RAI.ink }}>{c.teacher_name}</span>
                    <span className="text-cap ml-auto" style={{ color: RAI.inkSoft }}>{timeAgo(c.created_at)}</span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: RAI.ink }}>{c.body}</p>
                </motion.div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel delay={0.15}>
            <SectionTitle icon={ListChecks} title="Recent quiz attempts" />
            {detail.quiz_attempts.length === 0 && <p className="text-sm" style={{ color: RAI.inkSoft }}>No quizzes taken yet.</p>}
            <div className="flex flex-col gap-2">
              {detail.quiz_attempts.slice(0, 10).map((a) => {
                const open = openAttempt === a.id;
                const pct = a.score / a.total;
                return (
                  <div key={a.id} className="rounded-2xl border" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
                    <button type="button" onClick={() => setOpenAttempt(open ? null : a.id)} disabled={a.answers.length === 0} aria-expanded={a.answers.length > 0 ? open : undefined}
                      className="w-full flex items-center gap-3 p-3 text-left">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{lessonTitle(a.capsule_id)}</p>
                        <p className="text-cap" style={{ color: RAI.inkSoft }}>{a.capsule_id} · {timeAgo(a.created_at)}</p>
                      </div>
                      <Pill tone={pct >= 0.8 ? "mint" : pct >= 0.5 ? "amber" : "blush"}>{a.score}/{a.total}</Pill>
                      {a.answers.length > 0 && <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} style={{ color: RAI.inkFaint }} />}
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.ol className="px-3 pb-3 flex flex-col gap-2 overflow-hidden" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}>
                          {a.answers.map((ans, i) => (
                            <li key={i} className="rounded-xl p-2.5 text-xs" style={{ background: ans.is_correct ? RAI.mint : RAI.blush }}>
                              <p className="font-bold" style={{ color: RAI.ink }}>{i + 1}. {ans.question}</p>
                              <p className="mt-1" style={{ color: ans.is_correct ? RAI.mintInk : RAI.blushInk }}>
                                Chose: {ans.selected ?? "—"}{ans.is_correct ? " ✓" : ` · Correct: ${ans.correct_answer}`}
                              </p>
                            </li>
                          ))}
                        </motion.ol>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
