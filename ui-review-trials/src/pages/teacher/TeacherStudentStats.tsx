// Teacher → Progress: every student in a class with their Computational
// Thinking progress, sortable, with a quick comment and a link to the full
// student view.
import { ArrowRight, BarChart3, BookOpenCheck, Flame, FlaskConical, GraduationCap, MessageSquarePlus, Trophy, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { teacherClassProgress, teacherClasses, teacherSendComment, type StudentSummary, type TeacherClass } from "@/api/portal";
import {
  Avatar, EmptyState, ErrorNote, GlassPanel, Meter, Modal, PageHeader, Pill, RAI, RaiButton, SearchBox, StatTile, Tabs, TextArea,
  errText, timeAgo, useToast,
} from "@/components/rai/ui";
import { CT_LESSONS } from "@/features/ct/catalog";
import { ListSkeleton, PageSkeleton } from "@/components/ui/Skeleton";

type SortKey = "name" | "lessons" | "quiz" | "xp" | "active";

export function TeacherStudentStats() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [classes, setClasses] = useState<TeacherClass[] | null>(null);
  const [rows, setRows] = useState<StudentSummary[] | null>(null);
  const [sort, setSort] = useState<SortKey>("name");
  const [q, setQ] = useState("");
  const [commentFor, setCommentFor] = useState<StudentSummary | null>(null);
  const classId = params.get("class");

  useEffect(() => {
    teacherClasses().then((cls) => {
      setClasses(cls);
      if (cls.length && !cls.some((c) => c.id === classId)) setParams({ class: cls[0].id }, { replace: true });
    }).catch(() => setClasses([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!classId) return;
    setRows(null);
    teacherClassProgress(classId).then((p) => setRows(p.students)).catch(() => setRows([]));
  }, [classId]);

  const sorted = useMemo(() => {
    const list = (rows ?? []).filter((s) => !q || `${s.full_name} ${s.username}`.toLowerCase().includes(q.toLowerCase()));
    const by: Record<SortKey, (a: StudentSummary, b: StudentSummary) => number> = {
      name: (a, b) => a.full_name.localeCompare(b.full_name),
      lessons: (a, b) => b.lessons_completed - a.lessons_completed,
      quiz: (a, b) => (b.quiz_average ?? -1) - (a.quiz_average ?? -1),
      xp: (a, b) => b.xp_total - a.xp_total,
      active: (a, b) => new Date(b.last_active ?? 0).getTime() - new Date(a.last_active ?? 0).getTime(),
    };
    return [...list].sort(by[sort]);
  }, [rows, sort, q]);

  if (!classes) return <PageSkeleton panels={1} rows={6} />;
  if (classes.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Teacher portal" title="Student progress" />
        <GlassPanel><EmptyState icon={GraduationCap} title="No classes yet" text="Create a class first, then add students to track their progress."
          action={<RaiButton onClick={() => navigate("/teacher/classes")}>Go to classes</RaiButton>} /></GlassPanel>
      </>
    );
  }

  const list = rows ?? [];
  const quizzed = list.filter((s) => s.quiz_average !== null);
  const avgQuiz = quizzed.length ? Math.round(quizzed.reduce((a, s) => a + (s.quiz_average ?? 0), 0) / quizzed.length) : null;
  const avgLessons = list.length ? list.reduce((a, s) => a + s.lessons_completed, 0) / list.length : 0;
  const graphs = list.reduce((a, s) => a + s.mathlab_solved, 0);

  return (
    <>
      <PageHeader eyebrow="Teacher portal" title="Student progress"
        subtitle="Lessons, MathLab graphs and quiz scores for every student. Open a student to read their answers and leave a comment." />

      {classes.length > 1 && (
        <div className="mb-5">
          <Tabs value={classId ?? classes[0].id} onChange={(id) => setParams({ class: id })}
            items={classes.map((c) => ({ id: c.id, label: c.name, count: c.students.length }))} />
        </div>
      )}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatTile icon={Users} label="Students" value={list.length} />
        <StatTile icon={BookOpenCheck} label="Avg lessons completed" value={avgLessons.toFixed(1)} hint={`of ${CT_LESSONS.length}`} accent={RAI.navy} delay={0.05} />
        <StatTile icon={FlaskConical} label="MathLab graphs solved" value={graphs} accent="#3f8a80" delay={0.1} />
        <StatTile icon={Trophy} label="Quiz average" value={avgQuiz === null ? "—" : `${avgQuiz}%`} accent={RAI.amberInk} delay={0.15} />
      </div>

      <GlassPanel className="mt-5" delay={0.1}>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <h2 className="font-display text-lg font-extrabold flex items-center gap-2 mr-auto" style={{ color: RAI.ink }}>
            <BarChart3 className="w-5 h-5" style={{ color: RAI.violet }} /> Class roster
          </h2>
          <SearchBox value={q} onChange={setQ} placeholder="Find a student" className="w-full sm:w-56" />
          <Tabs value={sort} onChange={setSort} items={[
            { id: "name", label: "A–Z" }, { id: "lessons", label: "Lessons" }, { id: "quiz", label: "Quiz" },
            { id: "xp", label: "XP" }, { id: "active", label: "Recent" },
          ]} />
        </div>

        {!rows ? <ListSkeleton rows={6} /> : sorted.length === 0 ? (
          <EmptyState icon={Users} title="No students here" text="Add students from the Classes page." />
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="text-left text-cap font-extrabold uppercase tracking-wider" style={{ color: RAI.inkSoft }}>
                  <th className="px-2 pb-2">Student</th>
                  <th className="px-2 pb-2">Lessons</th>
                  <th className="px-2 pb-2">MathLab</th>
                  <th className="px-2 pb-2">Quiz avg</th>
                  <th className="px-2 pb-2">Level / streak</th>
                  <th className="px-2 pb-2">Last active</th>
                  <th className="px-2 pb-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.student_id} className="border-t" style={{ borderColor: RAI.line }}>
                    <td className="px-2 py-2.5">
                      <button type="button" onClick={() => navigate(`/teacher/students/${s.student_id}`)} className="flex items-center gap-2.5 text-left">
                        <Avatar name={s.full_name} size={32} />
                        <span>
                          <span className="block font-extrabold hover:underline" style={{ color: RAI.ink }}>{s.full_name}</span>
                          <span className="block text-cap" style={{ color: RAI.inkSoft }}>@{s.username}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-2 py-2.5 w-44">
                      <div className="flex items-center gap-2">
                        <Meter value={s.lessons_completed} max={CT_LESSONS.length} height={6} color={RAI.gradientViolet} />
                        <span className="text-xs font-extrabold w-10 text-right" style={{ color: RAI.ink }}>{s.lessons_completed}</span>
                      </div>
                    </td>
                    <td className="px-2 py-2.5"><Pill tone="blue"><FlaskConical className="w-3 h-3" /> {s.mathlab_solved}</Pill></td>
                    <td className="px-2 py-2.5">
                      {s.quiz_average === null ? <Pill tone="grey">—</Pill>
                        : <Pill tone={s.quiz_average >= 80 ? "mint" : s.quiz_average >= 50 ? "amber" : "blush"}>{s.quiz_average}% · {s.quizzes_taken}</Pill>}
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      <span className="text-xs font-bold" style={{ color: RAI.ink }}>Lv {s.level}</span>
                      <span className="text-xs font-bold ml-2 inline-flex items-center gap-0.5" style={{ color: RAI.peachInk }}><Flame className="w-3 h-3" />{s.streak_days}</span>
                    </td>
                    <td className="px-2 py-2.5 text-xs whitespace-nowrap" style={{ color: RAI.inkSoft }}>{timeAgo(s.last_active)}</td>
                    <td className="px-2 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <RaiButton size="sm" variant="soft" icon={<MessageSquarePlus className="w-3.5 h-3.5" />} onClick={() => setCommentFor(s)}>Comment</RaiButton>
                        <RaiButton size="sm" variant="violet" icon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate(`/teacher/students/${s.student_id}`)}>View</RaiButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <QuickComment student={commentFor} onClose={() => setCommentFor(null)}
        onSent={(id) => setRows((r) => r?.map((s) => (s.student_id === id ? { ...s, comments: s.comments + 1 } : s)) ?? null)} />
    </>
  );
}

export function QuickComment({ student, onClose, onSent }: {
  student: { student_id: string; full_name: string } | null; onClose: () => void; onSent?: (studentId: string) => void;
}) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setText(""); setError(null); }, [student?.student_id]);
  const send = async () => {
    if (!student || !text.trim()) return;
    setBusy(true); setError(null);
    try {
      await teacherSendComment(student.student_id, text.trim());
      toast(`Comment sent to ${student.full_name} and their parents`);
      onSent?.(student.student_id);
      onClose();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!student} onClose={onClose} title={`Comment on ${student?.full_name ?? ""}'s progress`}
      subtitle="The student sees it when they next sign in, and their parents see it in the parent portal."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!text.trim()} onClick={send}>Send comment</RaiButton></>}>
      <TextArea rows={5} value={text} onChange={(e) => setText(e.target.value)} autoFocus aria-label="Comment"
        placeholder="e.g. Great focus in the Fractions MathLab — next, retry the Equivalent fractions quiz." />
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </Modal>
  );
}
