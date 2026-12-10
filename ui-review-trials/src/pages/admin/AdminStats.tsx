import { BarChart3, Clock, Globe, Shield, User, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { getGlobalStats, type GlobalStats } from "@/api/client";
import { PageSkeleton } from "@/components/ui/Skeleton";
import {
  EmptyState, ErrorNote, GlassPanel, PageHeader, Pill, RAI, SectionTitle, StatTile,
} from "@/components/rai/ui";

export function AdminStats() {
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getGlobalStats()
      .then(setStats)
      .catch(() => { setFailed(true); return null; })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton tiles={4} panels={2} />;

  const logins = stats?.recent_logins ?? [];

  return (
    <>
      <PageHeader eyebrow="Super admin" title="Global Statistics" subtitle="Platform-wide usage, logins, and session tracking." />

      {failed && <div className="mb-5"><ErrorNote>Couldn't load statistics. The numbers below may be incomplete.</ErrorNote></div>}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-5">
        <StatTile icon={Users} label="Total Students" value={(stats?.total_students ?? 0).toLocaleString()} accent={RAI.blue} />
        <StatTile icon={Shield} label="Total Teachers" value={(stats?.total_teachers ?? 0).toLocaleString()} accent={RAI.navy} delay={0.04} />
        <StatTile icon={Globe} label="Total Schools" value={(stats?.total_schools ?? 0).toLocaleString()} accent={RAI.violet} delay={0.08} />
        <StatTile icon={BarChart3} label="Total Logins" value={(stats?.total_logins ?? 0).toLocaleString()} accent={RAI.peachInk} delay={0.12} />
      </div>

      <GlassPanel className="mb-5" delay={0.1}>
        <SectionTitle icon={Clock} title="Average Session Duration" />
        <p className="font-display text-3xl font-extrabold" style={{ color: RAI.ink }}>
          {stats?.avg_session_minutes?.toFixed(1) ?? "—"}{" "}
          <span className="text-lg font-semibold" style={{ color: RAI.inkSoft }}>minutes</span>
        </p>
      </GlassPanel>

      <GlassPanel delay={0.15}>
        <SectionTitle icon={User} title="Recent Login Sessions" />
        {logins.length === 0 ? (
          <EmptyState icon={User} title="No login sessions recorded yet." />
        ) : (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="text-xs font-extrabold uppercase tracking-wide" style={{ color: RAI.inkSoft, borderBottom: `1px solid ${RAI.line}` }}>
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">IP Address</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2">User Agent</th>
                </tr>
              </thead>
              <tbody>
                {logins.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-[var(--rai-tile)]" style={{ borderBottom: `1px solid ${RAI.line}` }}>
                    <td className="py-3 pr-4">
                      <p className="font-bold" style={{ color: RAI.ink }}>{l.full_name}</p>
                      <p className="text-xs" style={{ color: RAI.inkSoft }}>@{l.username}</p>
                    </td>
                    <td className="py-3 pr-4"><RoleBadge role={l.role} /></td>
                    <td className="py-3 pr-4 font-mono text-xs" style={{ color: RAI.inkSoft }}>{l.ip_address ?? "—"}</td>
                    <td className="py-3 pr-4" style={{ color: RAI.inkSoft }}>
                      {l.duration_minutes != null ? `${l.duration_minutes} min` : "—"}
                    </td>
                    <td className="py-3 pr-4 text-xs whitespace-nowrap" style={{ color: RAI.inkSoft }}>
                      {l.logged_in_at ? new Date(l.logged_in_at).toLocaleString() : "—"}
                    </td>
                    <td className="py-3 max-w-[200px] truncate text-xs" style={{ color: RAI.inkSoft }} title={l.user_agent ?? undefined}>
                      {l.user_agent ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </>
  );
}

const ROLE_TONE: Record<string, "blue" | "violet" | "peach" | "blush"> = {
  student: "blue",
  teacher: "violet",
  school_admin: "peach",
  super_admin: "blush",
};

function RoleBadge({ role }: { role: string }) {
  return <Pill tone={ROLE_TONE[role] ?? "grey"} className="capitalize">{role.replace("_", " ")}</Pill>;
}
