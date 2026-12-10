import { ArrowRight, BellRing, Copy, GraduationCap, Hourglass, Sparkles, Trophy, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  teacherClassProgress, teacherClasses, teacherJoinRequests,
  type JoinRequestRow, type StudentSummary, type TeacherClass,
} from "@/api/portal";
import {
  Avatar, EmptyState, GlassPanel, Meter, PageHeader, Pill, RAI, RaiButton, SectionTitle, StatTile, Tile, timeAgo, useToast,
} from "@/components/rai/ui";
import { useAuth } from "@/context/AuthContext";
import { CT_LESSONS } from "@/features/ct/catalog";
import { PageSkeleton } from "@/components/ui/Skeleton";

const WEEK = 7 * 86400 * 1000;

export function TeacherHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [classes, setClasses] = useState<TeacherClass[] | null>(null);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [requests, setRequests] = useState<JoinRequestRow[]>([]);

  useEffect(() => {
    teacherClasses().then(async (cls) => {
      setClasses(cls);
      const progress = await Promise.all(cls.map((c) => teacherClassProgress(c.id).catch(() => null)));
      setStudents(progress.flatMap((p) => p?.students ?? []));
    }).catch(() => setClasses([]));
    teacherJoinRequests().then(setRequests).catch(() => setRequests([]));
  }, []);

  const pending = requests.filter((r) => r.status === "pending");
  const quizzed = students.filter((s) => s.quiz_average !== null);
  const quizAvg = quizzed.length ? Math.round(quizzed.reduce((a, s) => a + (s.quiz_average ?? 0), 0) / quizzed.length) : null;
  const nudges = useMemo(() => students.filter((s) =>
    !s.last_active || Date.now() - new Date(s.last_active).getTime() > WEEK || (s.quiz_average !== null && s.quiz_average < 50),
  ).slice(0, 6), [students]);
  const stars = useMemo(() => [...students].sort((a, b) => b.xp_total - a.xp_total).slice(0, 5), [students]);

  if (!classes) return <PageSkeleton tiles={4} panels={2} />;

  return (
    <>
      <PageHeader eyebrow="Teacher portal" title={`Welcome back, ${user?.full_name?.split(" ")[0] ?? "Teacher"}`}
        subtitle="See how your classes are moving through Computational Thinking."
        actions={<RaiButton icon={<GraduationCap className="w-4 h-4" />} onClick={() => navigate("/teacher/classes")}>Manage classes</RaiButton>} />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatTile icon={GraduationCap} label="Classes" value={classes.length} delay={0} />
        <StatTile icon={Users} label="Students" value={students.length} accent={RAI.blue} delay={0.05} />
        <StatTile icon={Hourglass} label="Waiting for approval" value={pending.length} hint="Join-code sign-ups the school admin will approve" accent={RAI.peachInk} delay={0.1} />
        <StatTile icon={Trophy} label="Class quiz average" value={quizAvg === null ? "—" : `${quizAvg}%`} accent="#3f8a80" delay={0.15} />
      </div>

      <div className="grid gap-5 mt-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <GlassPanel delay={0.1}>
          <SectionTitle icon={GraduationCap} title="Your classes" subtitle="Share a join code so students can sign up into the class" />
          {classes.length === 0 ? (
            <EmptyState icon={GraduationCap} title="No classes yet" text="Create your first class to get a join code for your students."
              action={<RaiButton onClick={() => navigate("/teacher/classes")}>Create a class</RaiButton>} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {classes.map((c) => {
                const roster = students.filter((s) => s.class_id === c.id);
                const done = roster.reduce((a, s) => a + s.lessons_completed, 0);
                const avg = roster.length ? done / roster.length : 0;
                return (
                  <Tile key={c.id} onClick={() => navigate(`/teacher/student-stats?class=${c.id}`)}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display font-extrabold" style={{ color: RAI.ink }}>{c.name}</p>
                      <button type="button" title="Copy join code" aria-label={`Copy join code ${c.join_code}`}
                        onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(c.join_code); toast(`Copied join code ${c.join_code}`); }}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold tracking-wider"
                        style={{ background: `color-mix(in srgb, ${RAI.violet} 9%, transparent)`, color: RAI.violet }}>
                        <Copy className="w-3 h-3" /> {c.join_code}
                      </button>
                    </div>
                    <p className="text-xs font-semibold mt-1" style={{ color: RAI.inkSoft }}>
                      {c.students.length} student{c.students.length === 1 ? "" : "s"}
                      {c.pending_requests ? ` · ${c.pending_requests} waiting` : ""}
                    </p>
                    <div className="mt-3">
                      <div className="flex justify-between text-cap font-bold mb-1" style={{ color: RAI.inkSoft }}>
                        <span>Avg lessons completed</span><span>{avg.toFixed(1)} / {CT_LESSONS.length}</span>
                      </div>
                      <Meter value={avg} max={CT_LESSONS.length} color={RAI.gradientViolet} height={6} />
                    </div>
                  </Tile>
                );
              })}
            </div>
          )}
        </GlassPanel>

        <div className="flex flex-col gap-5">
          <GlassPanel delay={0.15}>
            <SectionTitle icon={BellRing} title="Could use a nudge" subtitle="Quiet for a week, or quiz average under 50%" />
            {nudges.length === 0 ? <p className="text-sm" style={{ color: RAI.inkSoft }}>Everyone is on track.</p> : (
              <div className="flex flex-col gap-2">
                {nudges.map((s) => (
                  <Tile key={s.student_id} className="!p-3 flex items-center gap-3" onClick={() => navigate(`/teacher/students/${s.student_id}`)}>
                    <Avatar name={s.full_name} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{s.full_name}</p>
                      <p className="text-cap" style={{ color: RAI.inkSoft }}>Last active {timeAgo(s.last_active)}</p>
                    </div>
                    {s.quiz_average !== null && <Pill tone={s.quiz_average < 50 ? "blush" : "amber"}>{s.quiz_average}%</Pill>}
                    <ArrowRight className="w-4 h-4 shrink-0" style={{ color: RAI.inkFaint }} />
                  </Tile>
                ))}
              </div>
            )}
          </GlassPanel>

          <GlassPanel delay={0.2}>
            <SectionTitle icon={Sparkles} title="Top learners" subtitle="By XP earned" />
            <div className="flex flex-col gap-2">
              {stars.map((s, i) => (
                <div key={s.student_id} className="flex items-center gap-3">
                  <span className="w-6 text-center font-display font-extrabold" style={{ color: i === 0 ? RAI.amberInk : RAI.inkSoft }}>{i + 1}</span>
                  <Avatar name={s.full_name} size={30} />
                  <button type="button" onClick={() => navigate(`/teacher/students/${s.student_id}`)} className="text-sm font-bold truncate flex-1 text-left hover:underline" style={{ color: RAI.ink }}>
                    {s.full_name}
                  </button>
                  <Pill tone="violet">Lv {s.level}</Pill>
                  <span className="text-xs font-extrabold w-16 text-right shrink-0" style={{ color: RAI.blue }}>{s.xp_total.toLocaleString()} XP</span>
                </div>
              ))}
              {stars.length === 0 && <p className="text-sm" style={{ color: RAI.inkSoft }}>No students yet.</p>}
            </div>
          </GlassPanel>
        </div>
      </div>
    </>
  );
}
