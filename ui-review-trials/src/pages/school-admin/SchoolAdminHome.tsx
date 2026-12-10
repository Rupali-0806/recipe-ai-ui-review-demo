// School admin → Overview: head counts, what's waiting, quick actions, and
// each teacher's classes.
import { ArrowRight, GraduationCap, HeartHandshake, Inbox, School, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  schoolClasses, schoolOverview, schoolSignupRequests, type SchoolClassRow, type SchoolOverviewOut, type SignupRequestRow,
} from "@/api/portal";
import { Avatar, ErrorNote, GlassPanel, PageHeader, Pill, RAI, RaiButton, SectionTitle, StatTile, Tile, timeAgo } from "@/components/rai/ui";
import { useAuth } from "@/context/AuthContext";
import { useSchoolScope } from "./scope";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function SchoolAdminHome() {
  const { user } = useAuth();
  const { orgId, base } = useSchoolScope();
  const navigate = useNavigate();
  const [ov, setOv] = useState<SchoolOverviewOut | null>(null);
  const [classes, setClasses] = useState<SchoolClassRow[]>([]);
  const [pending, setPending] = useState<SignupRequestRow[]>([]);
  const [ovFailed, setOvFailed] = useState(false);

  useEffect(() => {
    setOvFailed(false);
    schoolOverview(orgId).then(setOv).catch(() => { setOv(null); setOvFailed(true); });
    schoolClasses(orgId).then(setClasses).catch(() => setClasses([]));
    schoolSignupRequests("pending", orgId).then(setPending).catch(() => setPending([]));
  }, [orgId]);

  if (!ov && ovFailed) return <ErrorNote>Couldn't load this school's overview. Refresh the page to try again.</ErrorNote>;
  if (!ov) return <PageSkeleton tiles={4} panels={2} />;

  const byTeacher = classes.reduce<Record<string, SchoolClassRow[]>>((acc, c) => {
    const k = c.teacher_name ?? "No teacher";
    (acc[k] ??= []).push(c);
    return acc;
  }, {});

  return (
    <>
      <PageHeader eyebrow={orgId ? "Managing school" : "School admin"} title={ov.organization_name ?? "Your school"}
        subtitle={orgId ? "You're managing this school as the super admin." : `Welcome back, ${user?.full_name?.split(" ")[0] ?? ""}. Here's your school today.`}
        actions={<>
          <RaiButton variant="soft" icon={<UserPlus className="w-4 h-4" />} onClick={() => navigate(`${base}/users?role=teacher`)}>Add teacher</RaiButton>
          <RaiButton variant="soft" icon={<UserPlus className="w-4 h-4" />} onClick={() => navigate(`${base}/users?role=parent`)}>Add parent</RaiButton>
          <RaiButton icon={<UserPlus className="w-4 h-4" />} onClick={() => navigate(`${base}/users?role=student`)}>Add student</RaiButton>
        </>} />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <StatTile icon={School} label="Teachers" value={ov.total_teachers} />
        <StatTile icon={Users} label="Students" value={ov.total_students} accent={RAI.blue} delay={0.04} />
        <StatTile icon={HeartHandshake} label="Parents" value={ov.total_parents} accent="#c26a8a" delay={0.08} />
        <StatTile icon={GraduationCap} label="Classes" value={ov.total_classes} accent={RAI.navy} delay={0.12} />
        <StatTile icon={Inbox} label="Join requests" value={ov.pending_requests} hint="Waiting for your approval" accent={RAI.peachInk} delay={0.16} />
      </div>

      <div className="grid gap-5 mt-5 xl:grid-cols-2">
        <GlassPanel delay={0.1}>
          <SectionTitle icon={Inbox} title="Waiting for approval" subtitle="Students who used a class join code"
            action={<RaiButton size="sm" variant="soft" icon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate(`${base}/join-requests`)}>Review</RaiButton>} />
          {pending.length === 0 ? <p className="text-sm" style={{ color: RAI.inkSoft }}>No one is waiting.</p> : (
            <div className="flex flex-col gap-2">
              {pending.slice(0, 5).map((r) => (
                <Tile key={r.id} className="!p-3 flex items-center gap-3" onClick={() => navigate(`${base}/join-requests`)}>
                  <Avatar name={r.full_name} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{r.full_name}</p>
                    <p className="text-cap" style={{ color: RAI.inkSoft }}>{r.class_name} · {timeAgo(r.created_at)}</p>
                  </div>
                  <Pill tone="peach">Waiting</Pill>
                </Tile>
              ))}
            </div>
          )}
        </GlassPanel>

        <GlassPanel delay={0.15}>
          <SectionTitle icon={GraduationCap} title="Teachers and their classes"
            action={<RaiButton size="sm" variant="soft" icon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate(`${base}/classes`)}>Classes</RaiButton>} />
          {Object.keys(byTeacher).length === 0 ? <p className="text-sm" style={{ color: RAI.inkSoft }}>No classes yet.</p> : (
            <div className="flex flex-col gap-3">
              {Object.entries(byTeacher).map(([teacher, cls]) => (
                <div key={teacher} className="flex items-start gap-3">
                  <Avatar name={teacher} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold" style={{ color: RAI.ink }}>{teacher}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {cls.map((c) => (
                        <button key={c.id} type="button" onClick={() => navigate(`${base}/classes?class=${c.id}`)}>
                          <Pill tone="violet">{c.name} · {c.student_count}</Pill>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassPanel>
      </div>
    </>
  );
}
