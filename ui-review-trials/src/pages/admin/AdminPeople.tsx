// Super admin → People: search every login on the platform, across schools,
// and jump into the right school to manage them (or reset a password and
// switch a login on/off right here).
import { ArrowRight, KeyRound, Power, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { directory, listSchools, schoolResetPassword, schoolSetActive, type DirectoryUser, type SchoolOrg } from "@/api/portal";
import { ListSkeleton } from "@/components/ui/Skeleton";
import {
  Avatar, EmptyState, ErrorNote, Field, GlassPanel, Modal, PageHeader, Pill, RAI, RaiButton, SearchBox, SelectField, errText, useToast,
} from "@/components/rai/ui";

const ROLE_LABEL: Record<string, string> = {
  student: "Student", teacher: "Teacher", parent: "Parent", school_admin: "School admin", super_admin: "Super admin",
};

export function AdminPeople() {
  const navigate = useNavigate();
  const toast = useToast();
  const [schools, setSchools] = useState<SchoolOrg[]>([]);
  const [rows, setRows] = useState<DirectoryUser[] | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [orgId, setOrgId] = useState("");
  const [resetFor, setResetFor] = useState<DirectoryUser | null>(null);

  useEffect(() => { listSchools().then(setSchools).catch(() => setSchools([])); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      setRows(null);
      directory({ search: q || undefined, role: role || undefined, orgId: orgId || undefined }).then(setRows).catch(() => setRows([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, role, orgId]);

  const toggle = async (u: DirectoryUser) => {
    if (!u.organization_id) return;
    try {
      await schoolSetActive(u.id, !u.is_active, u.organization_id);
      setRows((l) => l?.map((x) => (x.id === u.id ? { ...x, is_active: !u.is_active } : x)) ?? null);
      toast(u.is_active ? `${u.full_name} can no longer sign in` : `${u.full_name} can sign in again`);
    } catch (e) { toast(errText(e), "error"); }
  };

  return (
    <>
      <PageHeader eyebrow="Super admin" title="People across schools" subtitle="Find anyone on the platform and manage their login." />
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <SearchBox value={q} onChange={setQ} placeholder="Name, username or email" className="w-full sm:w-72" />
        <SelectField value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role" className="w-full sm:w-44">
          <option value="">Every role</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </SelectField>
        <SelectField value={orgId} onChange={(e) => setOrgId(e.target.value)} aria-label="School" className="w-full sm:w-56">
          <option value="">Every school</option>
          {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </SelectField>
      </div>
      <GlassPanel>
        {!rows ? <ListSkeleton rows={8} /> : rows.length === 0 ? <EmptyState icon={Users} title="No one matches" /> : (
          <div className="flex flex-col gap-2">
            {rows.map((u) => (
              <div key={u.id} className="rounded-2xl border p-3 flex flex-wrap items-center gap-x-4 gap-y-2"
                style={{ background: u.is_active ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.4)", borderColor: RAI.line }}>
                <div className="flex items-center gap-3 min-w-0 flex-1 basis-60">
                  <Avatar name={u.full_name} size={36} />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{u.full_name} {!u.is_active && <Pill tone="blush" className="ml-1">Switched off</Pill>}</p>
                    <p className="text-cap truncate" style={{ color: RAI.inkSoft }}>@{u.username} · {u.email}</p>
                  </div>
                </div>
                <Pill tone="violet">{ROLE_LABEL[u.role] ?? u.role}</Pill>
                <span className="text-xs font-bold sm:w-48 truncate" style={{ color: RAI.inkSoft }}>{u.organization_name ?? "Platform"}</span>
                {u.organization_id && u.role !== "super_admin" && (
                  <div className="flex flex-wrap gap-1.5 ml-auto">
                    <RaiButton size="sm" variant="soft" icon={<KeyRound className="w-3.5 h-3.5" />} onClick={() => setResetFor(u)}>Password</RaiButton>
                    <RaiButton size="sm" variant={u.is_active ? "danger" : "success"} icon={<Power className="w-3.5 h-3.5" />} onClick={() => toggle(u)}>
                      {u.is_active ? "Switch off" : "Switch on"}
                    </RaiButton>
                    <RaiButton size="sm" variant="violet" icon={<ArrowRight className="w-3.5 h-3.5" />}
                      onClick={() => navigate(`/admin/schools/${u.organization_id}/users?role=${u.role}`)}>School</RaiButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
      <ResetModal user={resetFor} onClose={() => setResetFor(null)} />
    </>
  );
}

function ResetModal({ user, onClose }: { user: DirectoryUser | null; onClose: () => void }) {
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setPw(""); setError(null); }, [user?.id]);
  const submit = async () => {
    if (!user?.organization_id) return;
    setBusy(true); setError(null);
    try { await schoolResetPassword(user.id, pw, user.organization_id); toast(`Password reset for ${user.full_name}`); onClose(); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!user} onClose={onClose} title={`Reset ${user?.full_name ?? ""}'s password`}
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={pw.length < 6} onClick={submit}>Reset password</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (pw.length >= 6) submit(); }}>
        <Field label="New password" value={pw} onChange={(e) => setPw(e.target.value)} hint="At least 6 characters" autoFocus autoComplete="new-password" />
      </form>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </Modal>
  );
}
