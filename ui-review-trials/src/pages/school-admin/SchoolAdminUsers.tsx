// School admin → People: every login at the school, by role. Add teachers,
// students and parents; link parents to their children; move students
// between classes; reset passwords; switch a login off; remove it.
import {
  ArrowRight, Check, FileUp, GraduationCap, HeartHandshake, KeyRound, Link2, MoreHorizontal, Pencil, Plus, Power, School,
  ShieldCheck, Trash2, UserPlus, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  schoolBulkImport, schoolClasses, schoolCreatePerson, schoolDeletePerson, schoolLinkChildren, schoolPeople, schoolResetPassword,
  schoolSetActive, schoolUnlinkChild, schoolUpdatePerson, type SchoolClassRow, type SchoolPerson,
} from "@/api/portal";
import { Avatar, EmptyState, ErrorNote, Field, GlassPanel, Modal, PageHeader, Pill, RAI, RaiButton, SearchBox, SelectField, Tabs, errText, timeAgo, useToast, useUndo } from "@/components/rai/ui";
import { useAuth } from "@/context/AuthContext";
import { useSchoolScope } from "./scope";
import { ListSkeleton } from "@/components/ui/Skeleton";

type RoleTab = "teacher" | "student" | "parent" | "school_admin";
const ROLE_NAME: Record<RoleTab, string> = { teacher: "Teacher", student: "Student", parent: "Parent", school_admin: "School admin" };

export function SchoolAdminUsers() {
  const { user } = useAuth();
  const { orgId, base } = useSchoolScope();
  const navigate = useNavigate();
  const toast = useToast();
  const undoable = useUndo();
  const [params, setParams] = useSearchParams();
  const [people, setPeople] = useState<SchoolPerson[] | null>(null);
  const [classes, setClasses] = useState<SchoolClassRow[]>([]);
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<{ kind: "add" | "reset" | "delete" | "link" | "class" | "edit" | "import"; person?: SchoolPerson } | null>(null);
  const isSuper = user?.role === "super_admin";
  const tab = (params.get("role") as RoleTab) || "teacher";

  const load = useCallback(() => {
    schoolPeople(undefined, orgId).then(setPeople).catch(() => setPeople([]));
    schoolClasses(orgId).then(setClasses).catch(() => setClasses([]));
  }, [orgId]);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of people ?? []) c[p.role] = (c[p.role] ?? 0) + 1;
    return c;
  }, [people]);
  const shown = useMemo(() => (people ?? []).filter((p) => p.role === tab)
    .filter((p) => !q || `${p.full_name} ${p.username} ${p.email} ${p.class_name ?? ""} ${p.children.map((c) => c.full_name).join(" ")}`.toLowerCase().includes(q.toLowerCase())),
  [people, tab, q]);
  const students = (people ?? []).filter((p) => p.role === "student");
  const update = (p: SchoolPerson) => setPeople((list) => list?.map((x) => (x.id === p.id ? p : x)) ?? null);

  const tabs: { id: RoleTab; label: ReactNode; count: number }[] = [
    { id: "teacher", label: "Teachers", count: counts.teacher ?? 0 },
    { id: "student", label: "Students", count: counts.student ?? 0 },
    { id: "parent", label: "Parents", count: counts.parent ?? 0 },
    ...(isSuper ? [{ id: "school_admin" as RoleTab, label: "School admins", count: counts.school_admin ?? 0 }] : []),
  ];

  const toggleActive = async (p: SchoolPerson) => {
    try {
      update(await schoolSetActive(p.id, !p.is_active, orgId));
      toast(p.is_active ? `${p.full_name} can no longer sign in` : `${p.full_name} can sign in again`);
    } catch (e) { toast(errText(e), "error"); }
  };

  return (
    <>
      <PageHeader eyebrow="School management" title="People"
        subtitle="Create and look after every login at your school — teachers, students and parents."
        actions={<>
          <RaiButton variant="soft" icon={<FileUp className="w-4 h-4" />} onClick={() => setModal({ kind: "import" })}>Import CSV</RaiButton>
          <RaiButton icon={<UserPlus className="w-4 h-4" />} onClick={() => setModal({ kind: "add" })}>Add {ROLE_NAME[tab].toLowerCase()}</RaiButton>
        </>} />

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Tabs value={tab} onChange={(r) => setParams({ role: r })} items={tabs} />
        <SearchBox value={q} onChange={setQ} placeholder={`Search ${ROLE_NAME[tab].toLowerCase()}s`} className="w-full sm:w-64 sm:ml-auto" />
      </div>

      <GlassPanel>
        {!people ? <ListSkeleton rows={8} /> : shown.length === 0 ? (
          <EmptyState icon={tab === "teacher" ? School : tab === "parent" ? HeartHandshake : tab === "school_admin" ? ShieldCheck : GraduationCap}
            title={q ? "Nobody matches that search" : `No ${ROLE_NAME[tab].toLowerCase()}s yet`}
            action={!q && <RaiButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal({ kind: "add" })}>Add {ROLE_NAME[tab].toLowerCase()}</RaiButton>} />
        ) : (
          <div className="flex flex-col gap-2">
            {shown.map((p) => (
              <div key={p.id} className="rounded-2xl border p-3 flex flex-wrap items-center gap-x-4 gap-y-2"
                style={{ background: p.is_active ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.4)", borderColor: RAI.line }}>
                <div className="flex items-center gap-3 min-w-0 flex-1 basis-60">
                  <Avatar name={p.full_name} size={38} />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold truncate flex items-center gap-2" style={{ color: RAI.ink }}>
                      {p.full_name} {!p.is_active && <Pill tone="blush">Switched off</Pill>}
                    </p>
                    <p className="text-cap truncate" style={{ color: RAI.inkSoft }}>@{p.username} · {p.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 basis-56 flex-1">
                  {p.role === "student" && (
                    <button type="button" onClick={() => setModal({ kind: "class", person: p })} title="Change class">
                      <Pill tone={p.class_name ? "violet" : "amber"}><GraduationCap className="w-3 h-3" /> {p.class_name ?? "No class"}</Pill>
                    </button>
                  )}
                  {p.role === "student" && p.parents.map((par) => <Pill key={par.user_id} tone="grey"><HeartHandshake className="w-3 h-3" /> {par.full_name}</Pill>)}
                  {p.role === "teacher" && (p.classes.length ? p.classes.map((c) => <Pill key={c.id} tone="violet">{c.name}</Pill>) : <Pill tone="grey">No classes</Pill>)}
                  {p.role === "parent" && p.children.map((c) => (
                    <Pill key={c.student_id} tone="blue">
                      {c.full_name}
                      <button type="button" aria-label={`Unlink ${c.full_name}`} className="ml-0.5 -mr-1 rounded-full hover:bg-black/10"
                        onClick={async () => {
                          try { update(await schoolUnlinkChild(p.id, c.student_id, orgId)); toast(`${c.full_name} unlinked from ${p.full_name}`); }
                          catch (e) { toast(errText(e), "error"); }
                        }}><X className="w-3 h-3" /></button>
                    </Pill>
                  ))}
                  {p.role === "parent" && (
                    <button type="button" onClick={() => setModal({ kind: "link", person: p })}>
                      <Pill tone="amber"><Link2 className="w-3 h-3" /> {p.children.length ? "Link another child" : "Link a child"}</Pill>
                    </button>
                  )}
                </div>

                <p className="text-cap w-28" style={{ color: RAI.inkSoft }}>Last sign-in<br /><span className="font-bold" style={{ color: RAI.inkSoft }}>{timeAgo(p.last_login)}</span></p>

                <div className="flex items-center gap-1.5 ml-auto">
                  {p.role === "student" && p.student_id && (
                    <RaiButton size="sm" variant="violet" icon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate(`${base}/students/${p.student_id}`)}>Progress</RaiButton>
                  )}
                  <RowMenu items={[
                    { icon: Pencil, label: "Edit details", onClick: () => setModal({ kind: "edit", person: p }) },
                    { icon: KeyRound, label: "Reset password", onClick: () => setModal({ kind: "reset", person: p }) },
                    ...(p.id !== user?.id ? [{ icon: Power, label: p.is_active ? "Switch login off" : "Switch login on", onClick: () => toggleActive(p) }] : []),
                    ...(p.id !== user?.id ? [{ icon: Trash2, label: "Remove", danger: true, onClick: () => setModal({ kind: "delete", person: p }) }] : []),
                  ]} />
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      <AddPersonModal open={modal?.kind === "add"} role={tab} classes={classes} students={students} orgId={orgId}
        onClose={() => setModal(null)} onAdded={(p) => { setPeople((l) => [...(l ?? []), p]); toast(`${p.full_name} added — they can sign in as @${p.username}`); }} />
      <ResetPasswordModal person={modal?.kind === "reset" ? modal.person! : null} orgId={orgId} onClose={() => setModal(null)} />
      <EditModal person={modal?.kind === "edit" ? modal.person! : null} orgId={orgId} onClose={() => setModal(null)} onSaved={(p) => { update(p); toast("Details saved"); }} />
      <ChangeClassModal person={modal?.kind === "class" ? modal.person! : null} classes={classes} orgId={orgId} onClose={() => setModal(null)}
        onSaved={(p) => { update(p); toast(p.class_name ? `${p.full_name} moved to ${p.class_name}` : `${p.full_name} removed from their class`); load(); }} />
      <LinkChildModal person={modal?.kind === "link" ? modal.person! : null} students={students} orgId={orgId} onClose={() => setModal(null)}
        onSaved={(p) => { update(p); toast("Child linked — the parent can now follow their progress"); load(); }} />
      <ImportModal open={modal?.kind === "import"} orgId={orgId} onClose={() => setModal(null)} onDone={load} />
      <Modal open={modal?.kind === "delete"} onClose={() => setModal(null)} title={`Remove ${modal?.person?.full_name ?? ""}?`}
        subtitle="Their login and learning history are deleted (you get a few seconds to undo). To pause access instead, switch the login off."
        footer={<>
          <RaiButton variant="soft" onClick={() => setModal(null)}>Cancel</RaiButton>
          <RaiButton variant="danger" icon={<Trash2 className="w-4 h-4" />} onClick={() => {
            const p = modal?.person;
            if (!p) return;
            setModal(null);
            // Removed after a few seconds unless Undo is pressed.
            undoable(`Removing ${p.full_name}…`, async () => {
              try {
                await schoolDeletePerson(p.id, orgId);
                setPeople((l) => l?.filter((x) => x.id !== p.id) ?? null);
                toast(`${p.full_name} removed`);
              } catch (e) { toast(errText(e), "error"); }
            });
          }}>Remove</RaiButton>
        </>}>
        <p className="text-sm" style={{ color: RAI.inkSoft }}>@{modal?.person?.username}</p>
      </Modal>
    </>
  );
}

function RowMenu({ items }: { items: { icon: typeof Pencil; label: string; onClick: () => void; danger?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="rounded-full p-2 border"
        style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
        <MoreHorizontal className="w-4 h-4" style={{ color: RAI.ink }} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-1.5 w-52 rounded-2xl border p-1.5 shadow-lg z-20"
          style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" onClick={() => { setOpen(false); it.onClick(); }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-left hover:bg-black/[0.04]"
              style={{ color: it.danger ? RAI.blushInk : RAI.ink }}>
              <it.icon className="w-4 h-4" /> {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StudentPicker({ students, picked, onToggle, exclude = [] }: {
  students: SchoolPerson[]; picked: Set<string>; onToggle: (id: string) => void; exclude?: string[];
}) {
  const [q, setQ] = useState("");
  const list = students.filter((s) => s.student_id && !exclude.includes(s.student_id))
    .filter((s) => !q || `${s.full_name} ${s.username} ${s.class_name ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <SearchBox value={q} onChange={setQ} placeholder="Search students" />
      <div className="mt-2 max-h-56 overflow-y-auto flex flex-col gap-1 pr-1">
        {list.length === 0 && <p className="text-sm py-4 text-center" style={{ color: RAI.inkSoft }}>No students match.</p>}
        {list.map((s) => {
          const on = picked.has(s.student_id!);
          return (
            <button key={s.id} type="button" aria-pressed={on} onClick={() => onToggle(s.student_id!)}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 border text-left"
              style={{ background: on ? `color-mix(in srgb, ${RAI.violet} 7%, transparent)` : "rgba(255,255,255,0.7)", borderColor: on ? `color-mix(in srgb, ${RAI.violet} 40%, transparent)` : RAI.line }}>
              <span className="w-[18px] h-[18px] rounded-md border-2 flex items-center justify-center shrink-0"
                style={{ borderColor: on ? RAI.violet : "rgba(31,36,64,0.25)", background: on ? RAI.violet : "transparent" }}>
                {on && <Check className="w-3 h-3 text-white" />}
              </span>
              <span className="text-sm font-bold flex-1 truncate" style={{ color: RAI.ink }}>{s.full_name}</span>
              <span className="text-cap" style={{ color: RAI.inkSoft }}>{s.class_name ?? "No class"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AddPersonModal({ open, role, classes, students, orgId, onClose, onAdded }: {
  open: boolean; role: RoleTab; classes: SchoolClassRow[]; students: SchoolPerson[]; orgId: string | null;
  onClose: () => void; onAdded: (p: SchoolPerson) => void;
}) {
  const blank = { full_name: "", username: "", email: "", password: "Welcome123!", class_id: "" };
  const [f, setF] = useState(blank);
  const [kids, setKids] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setF(blank); setKids(new Set()); setError(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const emailOptional = role === "student";
  const ok = f.full_name.trim() && f.username.trim().length >= 2 && f.password.length >= 6 && (emailOptional || f.email.includes("@"));
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const kind = role === "school_admin" ? "school-admin" : role;
      const p = await schoolCreatePerson(kind, {
        full_name: f.full_name.trim(), username: f.username.trim(), email: f.email.trim() || undefined, password: f.password,
        class_id: role === "student" && f.class_id ? f.class_id : null,
        student_ids: role === "parent" ? [...kids] : undefined,
      }, orgId);
      onAdded(p);
      onClose();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} width={role === "parent" ? 620 : 520} title={`Add a ${ROLE_NAME[role].toLowerCase()}`}
      subtitle="They sign in on the same page as everyone else, with the username and password you set here."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!ok} icon={<UserPlus className="w-4 h-4" />} onClick={submit}>Add {ROLE_NAME[role].toLowerCase()}</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) submit(); }} className="grid gap-3 sm:grid-cols-2">
        <Field className="sm:col-span-2" label="Full name" value={f.full_name} onChange={set("full_name")} autoFocus
          onBlur={() => !f.username && f.full_name.trim() && setF((x) => ({ ...x, username: x.full_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") }))} />
        <Field label="Username" value={f.username} onChange={set("username")} autoComplete="off" />
        <Field label={emailOptional ? "Email (optional)" : "Email"} type="email" value={f.email} onChange={set("email")} autoComplete="off" />
        <Field label="Starting password" value={f.password} onChange={set("password")} hint="At least 6 characters" autoComplete="new-password" />
        {role === "student" && (
          <SelectField label="Class" value={f.class_id} onChange={set("class_id")}>
            <option value="">No class yet</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </SelectField>
        )}
        {role === "parent" && (
          <div className="sm:col-span-2">
            <p className="text-sm font-bold mb-1.5" style={{ color: RAI.ink }}>Their children <span className="font-semibold" style={{ color: RAI.inkSoft }}>({kids.size} picked)</span></p>
            <StudentPicker students={students} picked={kids}
              onToggle={(id) => setKids((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; })} />
          </div>
        )}
        {error && <div className="sm:col-span-2"><ErrorNote>{error}</ErrorNote></div>}
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ person, orgId, onClose }: { person: SchoolPerson | null; orgId: string | null; onClose: () => void }) {
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setPw(""); setError(null); }, [person?.id]);
  const make = () => {
    const words = ["Maple", "River", "Comet", "Pixel", "Tiger", "Lotus", "Orbit", "Cedar"];
    setPw(`${words[Math.floor(Math.random() * words.length)]}${Math.floor(100 + Math.random() * 900)}!`);
  };
  const submit = async () => {
    if (!person) return;
    setBusy(true); setError(null);
    try { await schoolResetPassword(person.id, pw, orgId); toast(`Password reset for ${person.full_name}`); onClose(); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!person} onClose={onClose} title={`Reset ${person?.full_name ?? ""}'s password`} subtitle="Share the new password with them; they can change it from their profile."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={pw.length < 6} icon={<KeyRound className="w-4 h-4" />} onClick={submit}>Reset password</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (pw.length >= 6) submit(); }} className="flex items-end gap-2">
        <Field className="flex-1" label="New password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="new-password" />
        <RaiButton variant="soft" onClick={make}>Suggest</RaiButton>
      </form>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </Modal>
  );
}

function EditModal({ person, orgId, onClose, onSaved }: { person: SchoolPerson | null; orgId: string | null; onClose: () => void; onSaved: (p: SchoolPerson) => void }) {
  const [f, setF] = useState({ full_name: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (person) setF({ full_name: person.full_name, email: person.email }); setError(null); }, [person]);
  const submit = async () => {
    if (!person) return;
    setBusy(true); setError(null);
    try { onSaved(await schoolUpdatePerson(person.id, { full_name: f.full_name.trim(), email: f.email.trim() }, orgId)); onClose(); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!person} onClose={onClose} title="Edit details" subtitle={person ? `@${person.username}` : undefined}
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!f.full_name.trim() || !f.email.includes("@")} onClick={submit}>Save</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-3">
        <Field label="Full name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} autoFocus />
        <Field label="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>
    </Modal>
  );
}

function ChangeClassModal({ person, classes, orgId, onClose, onSaved }: {
  person: SchoolPerson | null; classes: SchoolClassRow[]; orgId: string | null; onClose: () => void; onSaved: (p: SchoolPerson) => void;
}) {
  const [classId, setClassId] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setClassId(person?.class_id ?? ""); }, [person]);
  const submit = async () => {
    if (!person) return;
    setBusy(true);
    try { onSaved(await schoolUpdatePerson(person.id, classId ? { class_id: classId } : { clear_class: true }, orgId)); onClose(); }
    finally { setBusy(false); }
  };
  return (
    <Modal open={!!person} onClose={onClose} title={`Class for ${person?.full_name ?? ""}`}
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} onClick={submit}>Save</RaiButton></>}>
      <SelectField label="Class" value={classId} onChange={(e) => setClassId(e.target.value)}>
        <option value="">No class</option>
        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}{c.teacher_name ? ` — ${c.teacher_name}` : ""}</option>)}
      </SelectField>
    </Modal>
  );
}

function LinkChildModal({ person, students, orgId, onClose, onSaved }: {
  person: SchoolPerson | null; students: SchoolPerson[]; orgId: string | null; onClose: () => void; onSaved: (p: SchoolPerson) => void;
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => { setPicked(new Set()); }, [person?.id]);
  const submit = async () => {
    if (!person) return;
    setBusy(true);
    try { onSaved(await schoolLinkChildren(person.id, [...picked], orgId)); onClose(); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!person} onClose={onClose} width={600} title={`Link children to ${person?.full_name ?? ""}`}
      subtitle="The parent will see these children's progress and teacher comments, and can message their teachers."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={picked.size === 0} icon={<Link2 className="w-4 h-4" />} onClick={submit}>Link {picked.size || ""}</RaiButton></>}>
      <StudentPicker students={students} picked={picked} exclude={person?.children.map((c) => c.student_id) ?? []}
        onToggle={(id) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; })} />
    </Modal>
  );
}

function ImportModal({ open, orgId, onClose, onDone }: { open: boolean; orgId: string | null; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ students_created: number; teachers_created: number; rows_processed: number; errors: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setFile(null); setResult(null); setError(null); } }, [open]);
  const submit = async () => {
    if (!file) return;
    setBusy(true); setError(null);
    try { setResult(await schoolBulkImport(file, orgId)); onDone(); } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Import teachers and students"
      subtitle="CSV columns: role (student or teacher), full_name, username, email, password (optional), class_name (optional, students)."
      footer={<><RaiButton variant="soft" onClick={onClose}>{result ? "Done" : "Cancel"}</RaiButton>{!result && <RaiButton busy={busy} disabled={!file} icon={<FileUp className="w-4 h-4" />} onClick={submit}>Import</RaiButton>}</>}>
      {!result ? (
        <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 cursor-pointer text-center"
          style={{ borderColor: `color-mix(in srgb, ${RAI.violet} 33%, transparent)`, background: `color-mix(in srgb, ${RAI.violet} 3%, transparent)` }}>
          <FileUp className="w-8 h-8" style={{ color: RAI.violet }} />
          <span className="text-sm font-bold" style={{ color: RAI.ink }}>{file ? file.name : "Choose a .csv file"}</span>
          <span className="text-xs" style={{ color: RAI.inkSoft }}>Passwords default to Welcome123! when left blank</span>
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold" style={{ color: RAI.ink }}>
            {result.rows_processed} rows read · {result.teachers_created} teachers and {result.students_created} students added
          </p>
          {result.errors.length > 0 && (
            <ul className="text-xs rounded-xl p-3 max-h-40 overflow-y-auto" style={{ background: RAI.blush, color: RAI.blushInk }}>
              {result.errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
        </div>
      )}
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </Modal>
  );
}

