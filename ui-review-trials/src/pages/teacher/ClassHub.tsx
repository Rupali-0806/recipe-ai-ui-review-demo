// Teacher → Classes: create classes, share each class's join code, add
// students directly, move existing students of the school into a class, and
// see who signed up with the code (the school admin approves those).
import {
  ArrowRight, Check, Copy, GraduationCap, Hourglass, KeyRound, Pencil, Plus, RefreshCw, Search, Trash2, UserMinus, UserPlus, Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ListSkeleton, PageSkeleton } from "@/components/ui/Skeleton";
import {
  teacherAddStudent, teacherAssignStudents, teacherClasses, teacherCreateClass, teacherDeleteClass, teacherJoinRequests,
  teacherRegenerateCode, teacherRemoveStudent, teacherRenameClass, teacherSchoolStudents,
  type JoinRequestRow, type SchoolStudentPick, type TeacherClass,
} from "@/api/portal";
import { Avatar, EmptyState, ErrorNote, Field, GlassPanel, Modal, PageHeader, Pill, RAI, RaiButton, SearchBox, SectionTitle, Tile, errText, timeAgo, useToast, useUndo } from "@/components/rai/ui";

export function ClassHub() {
  const navigate = useNavigate();
  const toast = useToast();
  const undoable = useUndo();
  const [params, setParams] = useSearchParams();
  const [classes, setClasses] = useState<TeacherClass[] | null>(null);
  const [requests, setRequests] = useState<JoinRequestRow[]>([]);
  const [modal, setModal] = useState<null | "create" | "rename" | "add" | "assign" | "delete">(null);
  const selectedId = params.get("class");

  const load = () => teacherClasses().then((cls) => {
    setClasses(cls);
    if (cls.length && !cls.some((c) => c.id === selectedId)) setParams({ class: cls[0].id }, { replace: true });
  }).catch(() => setClasses([]));

  useEffect(() => {
    load();
    teacherJoinRequests().then(setRequests).catch(() => setRequests([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = classes?.find((c) => c.id === selectedId) ?? null;
  const replace = (c: TeacherClass) => setClasses((list) => list?.map((x) => (x.id === c.id ? c : x)) ?? null);
  const classRequests = requests.filter((r) => r.class_id === selected?.id);

  if (!classes) return <PageSkeleton panels={2} />;

  return (
    <>
      <PageHeader eyebrow="Teacher portal" title="Classes"
        subtitle="Every class has its own join code. Students who sign up with it wait for your school admin's approval."
        actions={<RaiButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal("create")}>New class</RaiButton>} />

      {classes.length === 0 ? (
        <GlassPanel>
          <EmptyState icon={GraduationCap} title="Create your first class" text="You'll get a join code to share, and can add students straight away."
            action={<RaiButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal("create")}>New class</RaiButton>} />
        </GlassPanel>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <GlassPanel className="!p-3 self-start">
            <div className="flex flex-col gap-1.5">
              {classes.map((c) => {
                const on = c.id === selected?.id;
                return (
                  <button key={c.id} type="button" onClick={() => setParams({ class: c.id })} aria-current={on ? "true" : undefined}
                    className="text-left rounded-2xl px-4 py-3 border transition-all"
                    style={{
                      background: on ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.5)",
                      borderColor: on ? `color-mix(in srgb, ${RAI.violet} 40%, transparent)` : "transparent",
                      boxShadow: on ? `0 0 0 3px color-mix(in srgb, ${RAI.violet} 12%, transparent)` : undefined,
                    }}>
                    <p className="font-extrabold text-sm" style={{ color: RAI.ink }}>{c.name}</p>
                    <p className="text-xs font-semibold mt-0.5 flex items-center gap-2" style={{ color: RAI.inkSoft }}>
                      <Users className="w-3 h-3" /> {c.students.length}
                      <KeyRound className="w-3 h-3 ml-1" /> {c.join_code}
                      {c.pending_requests > 0 && <Pill tone="peach" className="!py-0 !px-1.5 ml-auto">{c.pending_requests} waiting</Pill>}
                    </p>
                  </button>
                );
              })}
            </div>
          </GlassPanel>

          {selected && (
            <div className="flex flex-col gap-5 min-w-0">
              <GlassPanel>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-extrabold flex items-center gap-2" style={{ color: RAI.ink }}>
                      {selected.name}
                      <button type="button" onClick={() => setModal("rename")} aria-label="Rename class" className="rounded-full p-1.5 hover:bg-black/5">
                        <Pencil className="w-4 h-4" style={{ color: RAI.inkFaint }} />
                      </button>
                    </h2>
                    <p className="text-sm font-semibold" style={{ color: RAI.inkSoft }}>
                      {selected.students.length} student{selected.students.length === 1 ? "" : "s"}
                      {selected.created_at ? ` · created ${new Date(selected.created_at).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                  <div className="rounded-2xl px-4 py-3 border flex flex-wrap items-center gap-3" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
                    <div>
                      <p className="text-cap font-extrabold uppercase tracking-[0.16em]" style={{ color: RAI.inkSoft }}>Join code</p>
                      <p className="font-display text-2xl font-extrabold tracking-[0.18em]" style={{ color: RAI.violet }}>{selected.join_code}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <RaiButton size="sm" variant="soft" icon={<Copy className="w-3.5 h-3.5" />}
                        onClick={() => { navigator.clipboard?.writeText(selected.join_code); toast("Join code copied"); }}>Copy</RaiButton>
                      <RaiButton size="sm" variant="ghost" icon={<RefreshCw className="w-3.5 h-3.5" />}
                        onClick={async () => {
                          try { replace(await teacherRegenerateCode(selected.id)); toast("New join code made — the old one no longer works"); }
                          catch (e) { toast(errText(e), "error"); }
                        }}>New code</RaiButton>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-5">
                  <RaiButton icon={<UserPlus className="w-4 h-4" />} onClick={() => setModal("add")}>Add student</RaiButton>
                  <RaiButton variant="soft" icon={<Users className="w-4 h-4" />} onClick={() => setModal("assign")}>Assign existing students</RaiButton>
                  <RaiButton variant="soft" icon={<ArrowRight className="w-4 h-4" />} onClick={() => navigate(`/teacher/student-stats?class=${selected.id}`)}>Track progress</RaiButton>
                  <RaiButton variant="danger" className="ml-auto" icon={<Trash2 className="w-4 h-4" />} onClick={() => setModal("delete")}>Delete class</RaiButton>
                </div>
              </GlassPanel>

              <GlassPanel delay={0.05}>
                <SectionTitle icon={Users} title="Roster" subtitle="Students in this class" />
                {selected.students.length === 0 ? (
                  <EmptyState icon={Users} title="No students yet" text={`Share the join code ${selected.join_code}, add a student, or assign students already at your school.`} />
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {selected.students.map((s) => (
                      <Tile key={s.id} className="!p-3 flex items-center gap-3">
                        <Avatar name={s.full_name} size={36} />
                        <button type="button" onClick={() => navigate(`/teacher/students/${s.id}`)} className="min-w-0 flex-1 text-left">
                          <p className="text-sm font-extrabold truncate hover:underline" style={{ color: RAI.ink }}>{s.full_name}</p>
                          <p className="text-cap" style={{ color: RAI.inkSoft }}>@{s.username} · Lv {s.level} · {s.xp_total} XP</p>
                        </button>
                        <button type="button" title="Remove from class" aria-label={`Remove ${s.full_name} from class`}
                          onClick={async () => {
                            try { replace(await teacherRemoveStudent(selected.id, s.id)); toast(`${s.full_name} removed from ${selected.name}`); }
                            catch (e) { toast(errText(e), "error"); }
                          }}
                          className="rounded-full p-2 hover:bg-black/5">
                          <UserMinus className="w-4 h-4" style={{ color: RAI.blushInk }} />
                        </button>
                      </Tile>
                    ))}
                  </div>
                )}
              </GlassPanel>

              <GlassPanel delay={0.1}>
                <SectionTitle icon={Hourglass} title="Join-code sign-ups" subtitle="Your school admin approves these; approved students appear in the roster" />
                {classRequests.length === 0 ? <p className="text-sm" style={{ color: RAI.inkSoft }}>No sign-ups with this code yet.</p> : (
                  <div className="flex flex-col gap-2">
                    {classRequests.map((r) => (
                      <Tile key={r.id} className="!p-3 flex items-center gap-3">
                        <Avatar name={r.full_name} size={32} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{r.full_name}</p>
                          <p className="text-cap" style={{ color: RAI.inkSoft }}>@{r.username} · signed up {timeAgo(r.created_at)}</p>
                        </div>
                        <Pill tone={r.status === "pending" ? "peach" : r.status === "approved" ? "mint" : "blush"}>
                          {r.status === "pending" ? "Waiting for school admin" : r.status === "approved" ? "Approved" : "Not approved"}
                        </Pill>
                      </Tile>
                    ))}
                  </div>
                )}
              </GlassPanel>
            </div>
          )}
        </div>
      )}

      <CreateClassModal open={modal === "create"} onClose={() => setModal(null)}
        onCreated={(c) => { setClasses((l) => [c, ...(l ?? [])]); setParams({ class: c.id }); toast(`${c.name} created — join code ${c.join_code}`); }} />
      {selected && (
        <>
          <RenameModal open={modal === "rename"} onClose={() => setModal(null)} cls={selected} onSaved={(c) => { replace(c); toast("Class renamed"); }} />
          <AddStudentModal open={modal === "add"} onClose={() => setModal(null)} cls={selected}
            onAdded={(c, name) => { replace(c); toast(`${name} added to ${c.name}`); }} />
          <AssignModal open={modal === "assign"} onClose={() => setModal(null)} cls={selected}
            onAssigned={(c, n) => { replace(c); toast(`${n} student${n === 1 ? "" : "s"} assigned to ${c.name}`); load(); }} />
          <Modal open={modal === "delete"} onClose={() => setModal(null)} title={`Delete ${selected.name}?`}
            subtitle="Students stay at the school but leave this class. Pending sign-ups with this code are removed."
            footer={<>
              <RaiButton variant="soft" onClick={() => setModal(null)}>Keep class</RaiButton>
              <RaiButton variant="danger" icon={<Trash2 className="w-4 h-4" />} onClick={() => {
                const cl = selected;
                setModal(null);
                // Deleted after a few seconds unless Undo is pressed.
                undoable(`Deleting ${cl.name}…`, async () => {
                  try {
                    await teacherDeleteClass(cl.id);
                    setParams({}, { replace: true });
                    toast(`${cl.name} deleted`);
                    load();
                  } catch (e) { toast(errText(e), "error"); }
                });
              }}>Delete class</RaiButton>
            </>}>
            <p className="text-sm" style={{ color: RAI.inkSoft }}>{selected.students.length} student{selected.students.length === 1 ? "" : "s"} will be unassigned.</p>
          </Modal>
        </>
      )}
    </>
  );
}

function CreateClassModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (c: TeacherClass) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setName(""); setError(null); } }, [open]);
  const submit = async () => {
    if (!name.trim()) return;
    setBusy(true); setError(null);
    try { onCreated(await teacherCreateClass(name.trim())); onClose(); }
    catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="New class" subtitle="A join code is created for it automatically."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} onClick={submit} disabled={!name.trim()}>Create class</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-3">
        <Field label="Class name" placeholder="e.g. Grade 6 — Section B" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>
    </Modal>
  );
}

function RenameModal({ open, onClose, cls, onSaved }: { open: boolean; onClose: () => void; cls: TeacherClass; onSaved: (c: TeacherClass) => void }) {
  const [name, setName] = useState(cls.name);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setName(cls.name); }, [open, cls.name]);
  const submit = async () => {
    setBusy(true);
    try { onSaved(await teacherRenameClass(cls.id, name.trim())); onClose(); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Rename class"
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} onClick={submit} disabled={!name.trim()}>Save</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Class name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </form>
    </Modal>
  );
}

function AddStudentModal({ open, onClose, cls, onAdded }: {
  open: boolean; onClose: () => void; cls: TeacherClass; onAdded: (c: TeacherClass, name: string) => void;
}) {
  const [f, setF] = useState({ full_name: "", username: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setF({ full_name: "", username: "", email: "", password: "" }); setError(null); } }, [open]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const suggest = () => {
    if (f.username || !f.full_name.trim()) return;
    setF((x) => ({ ...x, username: x.full_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") }));
  };
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const c = await teacherAddStudent(cls.id, { full_name: f.full_name.trim(), username: f.username.trim(), email: f.email.trim() || undefined, password: f.password });
      onAdded(c, f.full_name.trim());
      onClose();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  const ok = f.full_name.trim() && f.username.trim().length >= 3 && f.password.length >= 6;
  return (
    <Modal open={open} onClose={onClose} title={`Add a student to ${cls.name}`} subtitle="Creates their login right away — share the username and password with them."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!ok} icon={<UserPlus className="w-4 h-4" />} onClick={submit}>Add student</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) submit(); }} className="grid gap-3 sm:grid-cols-2">
        <Field className="sm:col-span-2" label="Full name" value={f.full_name} onChange={set("full_name")} onBlur={suggest} autoFocus />
        <Field label="Username" value={f.username} onChange={set("username")} hint="At least 3 characters" autoComplete="off" />
        <Field label="Email (optional)" type="email" value={f.email} onChange={set("email")} autoComplete="off" />
        <Field className="sm:col-span-2" label="Starting password" type="text" value={f.password} onChange={set("password")} hint="At least 6 characters — they can change it from their profile" autoComplete="new-password" />
        {error && <div className="sm:col-span-2"><ErrorNote>{error}</ErrorNote></div>}
      </form>
    </Modal>
  );
}

function AssignModal({ open, onClose, cls, onAssigned }: {
  open: boolean; onClose: () => void; cls: TeacherClass; onAssigned: (c: TeacherClass, n: number) => void;
}) {
  const [all, setAll] = useState<SchoolStudentPick[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setPicked(new Set()); setQ(""); setAll(null);
    teacherSchoolStudents().then(setAll).catch(() => setAll([]));
  }, [open]);
  const list = useMemo(() => (all ?? [])
    .filter((s) => s.class_id !== cls.id)
    .filter((s) => !q || `${s.full_name} ${s.username} ${s.class_name ?? ""}`.toLowerCase().includes(q.toLowerCase())), [all, q, cls.id]);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const submit = async () => {
    setBusy(true);
    try { onAssigned(await teacherAssignStudents(cls.id, [...picked]), picked.size); onClose(); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} width={620} title={`Assign students to ${cls.name}`}
      subtitle="Students already at your school. Picking someone from another class moves them here."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton>
        <RaiButton busy={busy} disabled={picked.size === 0} icon={<Check className="w-4 h-4" />} onClick={submit}>Assign {picked.size || ""}</RaiButton></>}>
      <SearchBox value={q} onChange={setQ} placeholder="Search by name, username or class" />
      <div className="mt-3 max-h-[46vh] overflow-y-auto flex flex-col gap-1.5 pr-1">
        {!all && <ListSkeleton rows={5} />}
        {all && list.length === 0 && <EmptyState icon={Search} title="No students to assign" text="Everyone at your school who matches is already in this class." />}
        {list.map((s) => {
          const on = picked.has(s.student_id);
          return (
            <button key={s.student_id} type="button" onClick={() => toggle(s.student_id)} aria-pressed={on}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 border text-left transition-colors"
              style={{ background: on ? `color-mix(in srgb, ${RAI.violet} 7%, transparent)` : "rgba(255,255,255,0.7)", borderColor: on ? `color-mix(in srgb, ${RAI.violet} 40%, transparent)` : RAI.line }}>
              <span className="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0"
                style={{ borderColor: on ? RAI.violet : "rgba(31,36,64,0.25)", background: on ? RAI.violet : "transparent" }}>
                {on && <Check className="w-3.5 h-3.5 text-white" />}
              </span>
              <Avatar name={s.full_name} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{s.full_name}</span>
                <span className="block text-cap" style={{ color: RAI.inkSoft }}>@{s.username}</span>
              </span>
              <Pill tone={s.class_name ? "grey" : "amber"}>{s.class_name ?? "No class"}</Pill>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
