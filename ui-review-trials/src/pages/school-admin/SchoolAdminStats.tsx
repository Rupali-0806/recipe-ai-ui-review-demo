// School admin → Statistics: how every student is doing in Computational
// Thinking, and how active each teacher is.
import { ArrowRight, BarChart3, BookOpenCheck, FlaskConical, School, Trophy, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { schoolStats, type SchoolStatsOut } from "@/api/portal";
import { Avatar, EmptyState, ErrorNote, GlassPanel, Meter, PageHeader, Pill, RAI, SearchBox, SectionTitle, StatTile, Tabs } from "@/components/rai/ui";
import { CT_LESSONS } from "@/features/ct/catalog";
import { useSchoolScope } from "./scope";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function SchoolAdminStats() {
  const { orgId, base } = useSchoolScope();
  const navigate = useNavigate();
  const [stats, setStats] = useState<SchoolStatsOut | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"lessons" | "quiz" | "xp" | "name">("lessons");

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    schoolStats(orgId).then(setStats).catch(() => { setStats(null); setFailed(true); });
  }, [orgId]);

  const students = useMemo(() => {
    const list = (stats?.students ?? []).filter((s) => !q || `${s.full_name} ${s.username} ${s.class_name ?? ""}`.toLowerCase().includes(q.toLowerCase()));
    const by = {
      lessons: (a: typeof list[0], b: typeof list[0]) => b.lessons_completed - a.lessons_completed,
      quiz: (a: typeof list[0], b: typeof list[0]) => (b.quiz_average ?? -1) - (a.quiz_average ?? -1),
      xp: (a: typeof list[0], b: typeof list[0]) => b.xp_total - a.xp_total,
      name: (a: typeof list[0], b: typeof list[0]) => a.full_name.localeCompare(b.full_name),
    }[sort];
    return [...list].sort(by);
  }, [stats, q, sort]);

  if (!stats && failed) return <ErrorNote>Couldn't load school statistics. Refresh the page to try again.</ErrorNote>;
  if (!stats) return <PageSkeleton tiles={4} panels={2} />;

  const quizzed = stats.students.filter((s) => s.quiz_average !== null);
  const quizAvg = quizzed.length ? Math.round(quizzed.reduce((a, s) => a + (s.quiz_average ?? 0), 0) / quizzed.length) : null;
  const lessons = stats.students.reduce((a, s) => a + s.lessons_completed, 0);
  const graphs = stats.students.reduce((a, s) => a + s.mathlab_solved, 0);

  return (
    <>
      <PageHeader eyebrow="School management" title="Statistics" subtitle="Learning progress across the whole school." />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatTile icon={Users} label="Students" value={stats.total_students} />
        <StatTile icon={BookOpenCheck} label="Lessons completed" value={lessons} accent={RAI.navy} delay={0.05} />
        <StatTile icon={FlaskConical} label="MathLab graphs solved" value={graphs} accent="#3f8a80" delay={0.1} />
        <StatTile icon={Trophy} label="Quiz average" value={quizAvg === null ? "—" : `${quizAvg}%`} accent={RAI.amberInk} delay={0.15} />
      </div>

      <GlassPanel className="mt-5" delay={0.1}>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <h2 className="font-display text-lg font-extrabold flex items-center gap-2 mr-auto" style={{ color: RAI.ink }}>
            <BarChart3 className="w-5 h-5" style={{ color: RAI.violet }} /> Students
          </h2>
          <SearchBox value={q} onChange={setQ} placeholder="Find a student or class" className="w-full sm:w-60" />
          <Tabs value={sort} onChange={setSort} items={[{ id: "lessons", label: "Lessons" }, { id: "quiz", label: "Quiz" }, { id: "xp", label: "XP" }, { id: "name", label: "A–Z" }]} />
        </div>
        {students.length === 0 ? (
          <EmptyState icon={Users} title={q ? "No students match" : "No students yet"} />
        ) : (
        <div className="overflow-x-auto -mx-2">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-cap font-extrabold uppercase tracking-wider" style={{ color: RAI.inkSoft }}>
                <th className="px-2 pb-2">Student</th><th className="px-2 pb-2">Class</th><th className="px-2 pb-2">Lessons</th>
                <th className="px-2 pb-2">MathLab</th><th className="px-2 pb-2">Quiz avg</th><th className="px-2 pb-2">XP</th><th className="px-2 pb-2">Sign-ins</th><th><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-t cursor-pointer hover:bg-[var(--rai-tile)]" style={{ borderColor: RAI.line }} onClick={() => navigate(`${base}/students/${s.id}`)}
                  tabIndex={0} role="link" aria-label={`Open ${s.full_name}'s progress`}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`${base}/students/${s.id}`); } }}>
                  <td className="px-2 py-2.5"><span className="flex items-center gap-2.5"><Avatar name={s.full_name} size={30} />
                    <span><span className="block font-extrabold" style={{ color: RAI.ink }}>{s.full_name}</span><span className="block text-cap" style={{ color: RAI.inkSoft }}>@{s.username}</span></span></span></td>
                  <td className="px-2 py-2.5 text-xs font-bold" style={{ color: RAI.inkSoft }}>{s.class_name ?? "—"}</td>
                  <td className="px-2 py-2.5 w-40"><span className="flex items-center gap-2"><Meter value={s.lessons_completed} max={CT_LESSONS.length} height={6} color={RAI.gradientViolet} /><span className="text-xs font-extrabold" style={{ color: RAI.ink }}>{s.lessons_completed}</span></span></td>
                  <td className="px-2 py-2.5"><Pill tone="blue">{s.mathlab_solved}</Pill></td>
                  <td className="px-2 py-2.5">{s.quiz_average === null ? <Pill tone="grey">—</Pill> : <Pill tone={s.quiz_average >= 80 ? "mint" : s.quiz_average >= 50 ? "amber" : "blush"}>{s.quiz_average}%</Pill>}</td>
                  <td className="px-2 py-2.5 text-xs font-extrabold" style={{ color: RAI.blue }}>{s.xp_total.toLocaleString()}</td>
                  <td className="px-2 py-2.5 text-xs" style={{ color: RAI.inkSoft }}>{s.login_count}</td>
                  <td className="px-2 py-2.5"><ArrowRight className="w-4 h-4" style={{ color: RAI.inkFaint }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </GlassPanel>

      <GlassPanel className="mt-5" delay={0.15}>
        <SectionTitle icon={School} title="Teachers" subtitle="Classes and sign-in activity" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {stats.teachers.map((t) => (
            <div key={t.id} className="rounded-2xl border p-3 flex items-center gap-3" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
              <Avatar name={t.full_name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{t.full_name}</p>
                <p className="text-cap" style={{ color: RAI.inkSoft }}>{t.classes} class{t.classes === 1 ? "" : "es"} · {t.login_count} sign-ins</p>
              </div>
            </div>
          ))}
          {stats.teachers.length === 0 && <p className="text-sm" style={{ color: RAI.inkSoft }}>No teachers yet.</p>}
        </div>
      </GlassPanel>
    </>
  );
}
