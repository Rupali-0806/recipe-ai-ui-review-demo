// Super admin → Dashboard and Schools: every school on the platform, its
// head counts and status, adding new schools (with their school admin's
// login), and a way into each school's workspace.
import {
  ArrowRight, Building2, FileUp, HeartHandshake, Inbox, Plus, ScrollText, School, Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { bulkUploadOrganizations, getSystemLog, type SystemLogEntry } from "@/api/client";
import { createSchool, listSchools, platformOverview, type PlatformOverview, type SchoolOrg } from "@/api/portal";
import { ListSkeleton, PageSkeleton } from "@/components/ui/Skeleton";
import {
  EmptyState, ErrorNote, Field, GlassPanel, Modal, PageHeader, Pill, RAI, RaiButton, SearchBox, SectionTitle, SelectField,
  StatTile, Tile, errText, timeAgo, useToast,
} from "@/components/rai/ui";

const STATUS_TONE = { active: "mint", suspended: "blush", draft: "amber" } as const;

function SchoolCard({ s, onOpen }: { s: SchoolOrg; onOpen: () => void }) {
  return (
    <Tile onClick={onOpen}>
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${RAI.violet} 9%, transparent)` }}>
          <School className="w-5 h-5" style={{ color: RAI.violet }} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-extrabold truncate" style={{ color: RAI.ink }}>{s.name}</p>
          <p className="text-xs truncate" style={{ color: RAI.inkSoft }}>{s.admin_contact_name ?? "No admin contact"}{s.admin_contact_email ? ` · ${s.admin_contact_email}` : ""}</p>
        </div>
        <ArrowRight className="w-4 h-4 mt-1 shrink-0" style={{ color: RAI.inkFaint }} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <Pill tone={STATUS_TONE[s.status]}>{s.status}</Pill>
        <Pill tone="violet">{s.plan}</Pill>
        <Pill tone="grey"><Users className="w-3 h-3" /> {s.user_count} logins</Pill>
      </div>
    </Tile>
  );
}

export function AdminOverview() {
  const navigate = useNavigate();
  const [ov, setOv] = useState<PlatformOverview | null>(null);
  const [schools, setSchools] = useState<SchoolOrg[]>([]);
  const [log, setLog] = useState<SystemLogEntry[]>([]);
  const [ovFailed, setOvFailed] = useState(false);

  useEffect(() => {
    platformOverview().then(setOv).catch(() => { setOv(null); setOvFailed(true); });
    listSchools().then(setSchools).catch(() => setSchools([]));
    getSystemLog(8).then(setLog).catch(() => setLog([]));
  }, []);

  if (!ov && ovFailed) return <ErrorNote>Couldn't load the platform overview. Refresh the page to try again.</ErrorNote>;
  if (!ov) return <PageSkeleton tiles={4} panels={2} />;

  return (
    <>
      <PageHeader eyebrow="Super admin" title="All schools at a glance" subtitle="Every school, teacher, student and parent on Rai."
        actions={<RaiButton icon={<Building2 className="w-4 h-4" />} onClick={() => navigate("/admin/schools")}>Manage schools</RaiButton>} />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <StatTile icon={Building2} label="Schools" value={ov.total_schools} hint={`${ov.active_schools} active`} />
        <StatTile icon={School} label="Teachers" value={ov.total_teachers} accent={RAI.navy} delay={0.04} />
        <StatTile icon={Users} label="Students" value={ov.total_students} accent={RAI.blue} delay={0.08} />
        <StatTile icon={HeartHandshake} label="Parents" value={ov.total_parents} accent="#c26a8a" delay={0.12} />
        <StatTile icon={Inbox} label="Join requests" value={ov.pending_requests} hint="Waiting across all schools" accent={RAI.peachInk} delay={0.16} />
      </div>

      <div className="grid gap-5 mt-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <GlassPanel delay={0.1}>
          <SectionTitle icon={Building2} title="Schools" subtitle="Open a school to manage its people and classes"
            action={<RaiButton size="sm" variant="soft" icon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate("/admin/schools")}>All schools</RaiButton>} />
          <div className="grid gap-3 sm:grid-cols-2">
            {schools.slice(0, 6).map((s) => <SchoolCard key={s.id} s={s} onOpen={() => navigate(`/admin/schools/${s.id}`)} />)}
          </div>
          {schools.length === 0 && <EmptyState icon={Building2} title="No schools yet" action={<RaiButton onClick={() => navigate("/admin/schools")}>Add a school</RaiButton>} />}
        </GlassPanel>
        <GlassPanel delay={0.15}>
          <SectionTitle icon={ScrollText} title="Recent activity" />
          <div className="flex flex-col gap-2.5">
            {log.length === 0 && <p className="text-sm" style={{ color: RAI.inkSoft }}>Nothing yet.</p>}
            {log.map((l) => (
              <div key={l.id} className="flex gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: RAI.violet }} />
                <div className="min-w-0">
                  <p className="text-sm font-bold" style={{ color: RAI.ink }}>{l.message}</p>
                  <p className="text-cap" style={{ color: RAI.inkSoft }}>{timeAgo(l.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </>
  );
}

export function AdminSchools() {
  const navigate = useNavigate();
  const toast = useToast();
  const [schools, setSchools] = useState<SchoolOrg[] | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState<null | "create" | "import">(null);

  const load = useCallback(() => listSchools().then(setSchools).catch(() => setSchools([])), []);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => (schools ?? []).filter((s) =>
    (!q || `${s.name} ${s.admin_contact_name ?? ""} ${s.admin_contact_email ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    && (!status || s.status === status)), [schools, q, status]);

  return (
    <>
      <PageHeader eyebrow="Super admin" title="Schools" subtitle="Add a school with its school admin, then open it to manage teachers, students, parents and classes."
        actions={<>
          <RaiButton variant="soft" icon={<FileUp className="w-4 h-4" />} onClick={() => setModal("import")}>Import CSV</RaiButton>
          <RaiButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal("create")}>Add school</RaiButton>
        </>} />
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <SearchBox value={q} onChange={setQ} placeholder="Search schools or admin contacts" className="w-full sm:w-72" />
        <SelectField value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="w-full sm:w-40">
          <option value="">Any status</option><option value="active">Active</option><option value="draft">Draft</option><option value="suspended">Paused</option>
        </SelectField>
      </div>
      <GlassPanel>
        {!schools ? <ListSkeleton rows={6} /> : shown.length === 0 ? (
          <EmptyState icon={Building2} title={q || status ? "No schools match" : "No schools yet"} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((s) => <SchoolCard key={s.id} s={s} onOpen={() => navigate(`/admin/schools/${s.id}`)} />)}
          </div>
        )}
      </GlassPanel>

      <CreateSchoolModal open={modal === "create"} onClose={() => setModal(null)}
        onCreated={(s) => { toast(`${s.name} added`); load(); navigate(`/admin/schools/${s.id}`); }} />
      <ImportSchoolsModal open={modal === "import"} onClose={() => setModal(null)} onDone={load} />
    </>
  );
}

function CreateSchoolModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (s: SchoolOrg) => void }) {
  const blank = { name: "", admin_contact_name: "", admin_contact_email: "", admin_password: "", plan: "trial", status: "active" };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setF(blank); setError(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const ok = f.name.trim() && (!f.admin_contact_email || f.admin_password.length >= 6);
  const submit = async () => {
    setBusy(true); setError(null);
    try { onCreated(await createSchool({ ...f, name: f.name.trim(), admin_contact_email: f.admin_contact_email.trim() || undefined })); onClose(); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} width={580} title="Add a school"
      subtitle="Giving an admin email also creates that person's school admin login (username = the part before @)."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!ok} icon={<Plus className="w-4 h-4" />} onClick={submit}>Add school</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) submit(); }} className="grid gap-3 sm:grid-cols-2">
        <Field className="sm:col-span-2" label="School name" value={f.name} onChange={set("name")} autoFocus />
        <Field label="School admin's name" value={f.admin_contact_name} onChange={set("admin_contact_name")} />
        <Field label="School admin's email" type="email" value={f.admin_contact_email} onChange={set("admin_contact_email")} />
        <Field label="School admin's password" value={f.admin_password} onChange={set("admin_password")} hint="Needed when an email is given" autoComplete="new-password" />
        <SelectField label="Plan" value={f.plan} onChange={set("plan")}>
          <option value="trial">Trial</option><option value="standard">Standard</option><option value="enterprise">Enterprise</option>
        </SelectField>
        {error && <div className="sm:col-span-2"><ErrorNote>{error}</ErrorNote></div>}
      </form>
    </Modal>
  );
}

function ImportSchoolsModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ organizations_created: number; users_created: number; rows_processed: number; errors: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setFile(null); setResult(null); setError(null); } }, [open]);
  const submit = async () => {
    if (!file) return;
    setBusy(true); setError(null);
    try { setResult(await bulkUploadOrganizations(file)); onDone(); } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Import schools"
      subtitle="CSV columns: name, admin_contact_name, admin_contact_email, plan. Each admin gets a school admin login with the password Welcome123!."
      footer={<><RaiButton variant="soft" onClick={onClose}>{result ? "Done" : "Cancel"}</RaiButton>{!result && <RaiButton busy={busy} disabled={!file} onClick={submit}>Import</RaiButton>}</>}>
      {!result ? (
        <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 cursor-pointer text-center"
          style={{ borderColor: `color-mix(in srgb, ${RAI.violet} 33%, transparent)`, background: `color-mix(in srgb, ${RAI.violet} 3%, transparent)` }}>
          <FileUp className="w-8 h-8" style={{ color: RAI.violet }} />
          <span className="text-sm font-bold" style={{ color: RAI.ink }}>{file ? file.name : "Choose a .csv file"}</span>
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold" style={{ color: RAI.ink }}>{result.organizations_created} schools and {result.users_created} school admins added from {result.rows_processed} rows.</p>
          {result.errors.length > 0 && <ul className="text-xs rounded-xl p-3" style={{ background: RAI.blush, color: RAI.blushInk }}>{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        </div>
      )}
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </Modal>
  );
}

