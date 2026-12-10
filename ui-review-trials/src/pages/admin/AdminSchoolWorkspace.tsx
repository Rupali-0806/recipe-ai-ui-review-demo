// Super admin → one school: the school admin's own pages (overview, people,
// classes, join requests, statistics), opened for this school. Every call
// they make carries the school's id, so the super admin can do anything the
// school admin can — and also manage the school's admins.
import { ArrowLeft, BarChart3, BookOpen, GraduationCap, Inbox, LayoutDashboard, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { schoolSummary, updateSchool, type SchoolSummary } from "@/api/portal";
import { ErrorNote, GlassPanel, Pill, RAI, RaiButton, SelectField, errText, useToast } from "@/components/rai/ui";
import { SchoolScopeProvider } from "@/pages/school-admin/scope";

export function AdminSchoolWorkspace() {
  const { orgId = "" } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [summary, setSummary] = useState<SchoolSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const base = `/admin/schools/${orgId}`;

  useEffect(() => { setFailed(false); schoolSummary(orgId).then(setSummary).catch(() => { setSummary(null); setFailed(true); }); }, [orgId]);

  const org = summary?.organization;
  const tabs = [
    { to: base, label: "Overview", icon: LayoutDashboard, end: true },
    { to: `${base}/users`, label: "People", icon: Users },
    { to: `${base}/classes`, label: "Classes", icon: GraduationCap },
    { to: `${base}/join-requests`, label: "Join requests", icon: Inbox },
    { to: `${base}/stats`, label: "Statistics", icon: BarChart3 },
    { to: `${base}/content`, label: "Content", icon: BookOpen },
  ];

  const change = async (body: { plan?: string; status?: string }) => {
    try {
      const o = await updateSchool(orgId, body);
      setSummary((s) => (s ? { ...s, organization: o } : s));
      toast(`${o.name} updated`);
    } catch (e) { toast(errText(e), "error"); }
  };

  return (
    <SchoolScopeProvider value={{ orgId, base, schoolName: org?.name }}>
      <RaiButton size="sm" variant="soft" className="mb-4" icon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate("/admin/schools")}>
        All schools
      </RaiButton>

      <GlassPanel className="mb-6 !p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 mr-auto">
            <p className="text-cap font-extrabold uppercase tracking-[0.14em]" style={{ color: RAI.violet }}>School workspace</p>
            <p className="font-display text-xl font-extrabold" style={{ color: RAI.ink }}>{org?.name ?? (failed ? "School unavailable" : "…")}</p>
          </div>
          {org && (
            <>
              <Pill tone={org.status === "active" ? "mint" : org.status === "suspended" ? "blush" : "amber"}>{org.status}</Pill>
              <SelectField value={org.plan} onChange={(e) => change({ plan: e.target.value })} aria-label="Plan" className="w-36">
                <option value="trial">Trial</option><option value="standard">Standard</option><option value="enterprise">Enterprise</option>
              </SelectField>
              {org.status !== "active"
                ? <RaiButton size="sm" variant="success" onClick={() => change({ status: "active" })}>Activate</RaiButton>
                : <RaiButton size="sm" variant="danger" onClick={() => change({ status: "suspended" })}>Pause access</RaiButton>}
            </>
          )}
        </div>
        {failed && <div className="mt-3"><ErrorNote>Couldn't load this school's details.</ErrorNote></div>}
        <nav className="flex flex-wrap gap-1.5 mt-4" aria-label="School sections">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end}
              className={({ isActive }) => `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold border transition-colors ${isActive ? "text-white border-transparent" : ""}`}
              style={({ isActive }) => (isActive
                ? { background: RAI.gradient }
                : { background: "var(--rai-tile)", borderColor: RAI.line, color: RAI.ink })}>
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </NavLink>
          ))}
        </nav>
      </GlassPanel>

      <Outlet />
    </SchoolScopeProvider>
  );
}
