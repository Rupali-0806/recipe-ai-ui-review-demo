// School admin → Classes: every class at the school with its teacher, join
// code and roster. Create a class for a teacher, rename it, hand it to a
// different teacher, issue a new join code, assign students, or delete it.
import {
  ArrowRight, Check, Copy, GraduationCap, KeyRound, Pencil, Plus, RefreshCw, School, Trash2, UserCog, Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  schoolAssignStudents, schoolAssignTeacher, schoolClassStudents, schoolClasses, schoolCreateClass, schoolDeleteClass, schoolPeople,
  schoolRegenerateCode, schoolRenameClass, type SchoolClassRow, type SchoolPerson, type StudentSummary,
} from "@/api/portal";
import { Avatar, EmptyState, ErrorNote, Field, GlassPanel, Meter, Modal, PageHeader, Pill, RAI, RaiButton, SearchBox, SectionTitle, SelectField, Tile, errText, useToast, useUndo } from "@/components/rai/ui";
import { CT_LESSONS } from "@/features/ct/catalog";
import { useSchoolScope } from "./scope";
import { ListSkeleton, PageSkeleton } from "@/components/ui/Skeleton";

export function SchoolAdminClasses() {
  const { orgId, base } = useSchoolScope();
  const navigate = useNavigate();
  const toast = useToast();
  const undoable = useUndo();
  const [params, setParams] = useSearchParams();
  const [classes, setClasses] = useState<SchoolClassRow[] | null>(null);
  const [teachers, setTeachers] = useState<SchoolPerson[]>([]);
  const [students, setStudents] = useState<SchoolPerson[]>([]);
  const [roster, setRoster] = useState<StudentSummary[] | null>(null);
  const [modal, setModal] = useState<null | "create" | "rename" | "teacher" | "assign" | "delete">(null);
  const selectedId = params.get("class");

  const load = useCallback(() => {
    schoolClasses(orgId).then((cls) => {
      setClasses(cls);
      if (cls.length && !cls.some((c) => c.id === selectedId)) setParams({ class: cls[0].id }, { replace: true });
    }).catch(() => setClasses([]));
    schoolPeople("teacher", orgId).then(setTeachers).catch(() => setTeachers([]));
    schoolPeople("student", orgId).then(setStudents).catch(() => setStudents([]));
  }, [orgId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!selectedId) return;
    setRoster(null);
    schoolClassStudents(selectedId, orgId).then(setRoster).catch(() => setRoster([]));
  }, [selectedId, orgId]);

  const selected = classes?.find((c) => c.id === selectedId) ?? null;
  const replace = (c: SchoolClassRow) => setClasses((l) => l?.map((x) => (x.id === c.id ? c : x)) ?? null);

  if (!classes) return <PageSkeleton panels={2} />;

  return (
    <>
      <PageHeader eyebrow="School management" title="Classes"
        subtitle="Each class has a teacher and a join code. Students who sign up with a code appear in Join requests for you to approve."
        actions={<RaiButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal("create")} disabled={teachers.length === 0}>New class</RaiButton>} />

      {teachers.length === 0 && (
        <div className="mb-4"><ErrorNote>Add a teacher first (People → Teachers) — every class needs one.</ErrorNote></div>
      )}

      {classes.length === 0 ? (
        <GlassPanel><EmptyState icon={GraduationCap} title="No classes yet" text="Create a class and choose its teacher." /></GlassPanel>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <GlassPanel className="!p-3 self-start">
            <div className="flex flex-col gap-1.5">
              {classes.map((c) => {
                const on = c.id === selected?.id;
                return (
                  <button key={c.id} type="button" onClick={() => setParams({ class: c.id })} aria-current={on ? "true" : undefined}
                    className="text-left rounded-2xl px-4 py-3 border transition-all"
                    style={{
                      background: on ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.5)",
                      borderColor: on ? `color-mix(in srgb, ${RAI.violet} 40%, transparent)` : "transparent", boxShadow: on ? `0 0 0 3px color-mix(in srgb, ${RAI.violet} 12%, transparent)` : undefined,
                    }}>
                    <p className="font-extrabold text-sm" style={{ color: RAI.ink }}>{c.name}</p>
                    <p className="text-xs font-semibold mt-0.5" style={{ color: RAI.inkSoft }}>{c.teacher_name ?? "No teacher"}</p>
                    <p className="text-xs font-semibold mt-1 flex items-center gap-2" style={{ color: RAI.inkSoft }}>
                      <Users className="w-3 h-3" /> {c.student_count}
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
                    <p className="text-sm font-semibold flex items-center gap-2" style={{ color: RAI.inkSoft }}>
                      <School className="w-4 h-4" /> {selected.teacher_name ?? "No teacher"}
                      <button type="button" onClick={() => setModal("teacher")} aria-label="Change teacher" className="text-xs font-extrabold underline" style={{ color: RAI.blue }}>Change</button>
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
                          try { replace(await schoolRegenerateCode(selected.id, orgId)); toast("New join code issued"); }
                          catch (e) { toast(errText(e), "error"); }
                        }}>New code</RaiButton>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-5">
                  <RaiButton icon={<Users className="w-4 h-4" />} onClick={() => setModal("assign")}>Assign students</RaiButton>
                  <RaiButton variant="soft" icon={<UserCog className="w-4 h-4" />} onClick={() => setModal("teacher")}>Change teacher</RaiButton>
                  <RaiButton variant="danger" className="ml-auto" icon={<Trash2 className="w-4 h-4" />} onClick={() => setModal("delete")}>Delete class</RaiButton>
                </div>
              </GlassPanel>

              <GlassPanel delay={0.05}>
                <SectionTitle icon={Users} title="Roster and progress" subtitle={`${selected.student_count} student${selected.student_count === 1 ? "" : "s"}`} />
                {!roster ? <ListSkeleton rows={4} /> : roster.length === 0 ? (
                  <EmptyState icon={Users} title="No students in this class" text="Assign students, or share the join code." />
                ) : (
                  <div className="grid gap-2 md:grid-cols-2">
                    {roster.map((s) => (
                      <Tile key={s.student_id} className="!p-3" onClick={() => navigate(`${base}/students/${s.student_id}`)}>
                        <div className="flex items-center gap-3">
                          <Avatar name={s.full_name} size={34} />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{s.full_name}</p>
                            <p className="text-cap" style={{ color: RAI.inkSoft }}>Lv {s.level} · {s.xp_total} XP</p>
                          </div>
                          {s.quiz_average !== null && <Pill tone={s.quiz_average >= 80 ? "mint" : s.quiz_average >= 50 ? "amber" : "blush"}>{s.quiz_average}%</Pill>}
                          <ArrowRight className="w-4 h-4 shrink-0" style={{ color: RAI.inkFaint }} />
                        </div>
                        <div className="mt-2.5 flex items-center gap-2">
                          <Meter value={s.lessons_completed} max={CT_LESSONS.length} height={5} color={RAI.gradientViolet} />
                          <span className="text-cap font-bold whitespace-nowrap" style={{ color: RAI.inkSoft }}>{s.lessons_completed} lessons</span>
                        </div>
                      </Tile>
                    ))}
                  </div>
                )}
              </GlassPanel>
            </div>
          )}
        </div>
      )}

      <CreateClassModal open={modal === "create"} teachers={teachers} orgId={orgId} onClose={() => setModal(null)}
        onCreated={(c) => { setClasses((l) => [c, ...(l ?? [])]); setParams({ class: c.id }); toast(`${c.name} created — join code ${c.join_code}`); }} />
      {selected && (
        <>
          <RenameModal open={modal === "rename"} cls={selected} orgId={orgId} onClose={() => setModal(null)} onSaved={(c) => { replace(c); toast("Class renamed"); }} />
          <TeacherModal open={modal === "teacher"} cls={selected} teachers={teachers} orgId={orgId} onClose={() => setModal(null)}
            onSaved={(c) => { replace(c); toast(`${c.name} is now taught by ${c.teacher_name}`); }} />
          <AssignModal open={modal === "assign"} cls={selected} students={students} orgId={orgId} onClose={() => setModal(null)}
            onSaved={(c, n) => {
              replace(c); toast(`${n} student${n === 1 ? "" : "s"} assigned to ${c.name}`);
              schoolClassStudents(c.id, orgId).then(setRoster).catch(() => null); load();
            }} />
          <Modal open={modal === "delete"} onClose={() => setModal(null)} title={`Delete ${selected.name}?`}
            subtitle="Students stay at the school without a class. Pending sign-ups with this join code are removed."
            footer={<>
              <RaiButton variant="soft" onClick={() => setModal(null)}>Keep class</RaiButton>
              <RaiButton variant="danger" icon={<Trash2 className="w-4 h-4" />} onClick={() => {
                // Deleted after a few seconds unless Undo is pressed.
                const cl = selected;
                setModal(null);
                undoable(`Deleting ${cl.name}…`, async () => {
                  try { await schoolDeleteClass(cl.id, orgId); setParams({}, { replace: true }); toast(`${cl.name} deleted`); load(); }
                  catch (e) { toast(errText(e), "error"); }
                });
              }}>Delete class</RaiButton>
            </>}>
            <p className="text-sm" style={{ color: RAI.inkSoft }}>{selected.student_count} student{selected.student_count === 1 ? "" : "s"} will be unassigned.</p>
          </Modal>
        </>
      )}
    </>
  );
}

function CreateClassModal({ open, teachers, orgId, onClose, onCreated }: {
  open: boolean; teachers: SchoolPerson[]; orgId: string | null; onClose: () => void; onCreated: (c: SchoolClassRow) => void;
}) {
  const [name, setName] = useState("");
  const [teacher, setTeacher] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) { setName(""); setTeacher(teachers[0]?.teacher_id ?? ""); setError(null); } }, [open, teachers]);
  const submit = async () => {
    setBusy(true); setError(null);
    try { onCreated(await schoolCreateClass(name.trim(), teacher || null, orgId)); onClose(); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="New class" subtitle="A join code is created automatically."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!name.trim() || !teacher} onClick={submit}>Create class</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim() && teacher) submit(); }} className="flex flex-col gap-3">
        <Field label="Class name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grade 7 — Section A" autoFocus />
        <SelectField label="Teacher" value={teacher} onChange={(e) => setTeacher(e.target.value)}>
          {teachers.map((t) => <option key={t.id} value={t.teacher_id ?? ""}>{t.full_name}</option>)}
        </SelectField>
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>
    </Modal>
  );
}

function RenameModal({ open, cls, orgId, onClose, onSaved }: {
  open: boolean; cls: SchoolClassRow; orgId: string | null; onClose: () => void; onSaved: (c: SchoolClassRow) => void;
}) {
  const [name, setName] = useState(cls.name);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setName(cls.name); }, [open, cls.name]);
  const submit = async () => { setBusy(true); try { onSaved(await schoolRenameClass(cls.id, name.trim(), orgId)); onClose(); } finally { setBusy(false); } };
  return (
    <Modal open={open} onClose={onClose} title="Rename class"
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!name.trim()} onClick={submit}>Save</RaiButton></>}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}><Field label="Class name" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></form>
    </Modal>
  );
}

function TeacherModal({ open, cls, teachers, orgId, onClose, onSaved }: {
  open: boolean; cls: SchoolClassRow; teachers: SchoolPerson[]; orgId: string | null; onClose: () => void; onSaved: (c: SchoolClassRow) => void;
}) {
  const [teacher, setTeacher] = useState(cls.teacher_id ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setTeacher(cls.teacher_id ?? ""); }, [open, cls.teacher_id]);
  const submit = async () => { setBusy(true); try { onSaved(await schoolAssignTeacher(cls.id, teacher, orgId)); onClose(); } finally { setBusy(false); } };
  return (
    <Modal open={open} onClose={onClose} title={`Teacher for ${cls.name}`}
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={!teacher} onClick={submit}>Save</RaiButton></>}>
      <SelectField label="Teacher" value={teacher} onChange={(e) => setTeacher(e.target.value)}>
        {teachers.map((t) => <option key={t.id} value={t.teacher_id ?? ""}>{t.full_name}</option>)}
      </SelectField>
    </Modal>
  );
}

function AssignModal({ open, cls, students, orgId, onClose, onSaved }: {
  open: boolean; cls: SchoolClassRow; students: SchoolPerson[]; orgId: string | null; onClose: () => void; onSaved: (c: SchoolClassRow, n: number) => void;
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setPicked(new Set()); setQ(""); } }, [open]);
  const list = useMemo(() => students.filter((s) => s.student_id && s.class_id !== cls.id)
    .filter((s) => !q || `${s.full_name} ${s.username} ${s.class_name ?? ""}`.toLowerCase().includes(q.toLowerCase())), [students, cls.id, q]);
  const submit = async () => { setBusy(true); try { onSaved(await schoolAssignStudents(cls.id, [...picked], orgId), picked.size); onClose(); } finally { setBusy(false); } };
  return (
    <Modal open={open} onClose={onClose} width={620} title={`Assign students to ${cls.name}`} subtitle="Picking a student from another class moves them here."
      footer={<><RaiButton variant="soft" onClick={onClose}>Cancel</RaiButton><RaiButton busy={busy} disabled={picked.size === 0} icon={<Check className="w-4 h-4" />} onClick={submit}>Assign {picked.size || ""}</RaiButton></>}>
      <SearchBox value={q} onChange={setQ} placeholder="Search by name, username or class" />
      <div className="mt-3 max-h-[46vh] overflow-y-auto flex flex-col gap-1.5 pr-1">
        {list.length === 0 && <p className="text-sm py-6 text-center" style={{ color: RAI.inkSoft }}>No other students to assign.</p>}
        {list.map((s) => {
          const on = picked.has(s.student_id!);
          return (
            <button key={s.id} type="button" aria-pressed={on} onClick={() => setPicked((p) => { const n = new Set(p); if (n.has(s.student_id!)) n.delete(s.student_id!); else n.add(s.student_id!); return n; })}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 border text-left"
              style={{ background: on ? `color-mix(in srgb, ${RAI.violet} 7%, transparent)` : "rgba(255,255,255,0.7)", borderColor: on ? `color-mix(in srgb, ${RAI.violet} 40%, transparent)` : RAI.line }}>
              <span className="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0"
                style={{ borderColor: on ? RAI.violet : "rgba(31,36,64,0.25)", background: on ? RAI.violet : "transparent" }}>
                {on && <Check className="w-3.5 h-3.5 text-white" />}
              </span>
              <Avatar name={s.full_name} size={30} />
              <span className="text-sm font-extrabold flex-1 truncate" style={{ color: RAI.ink }}>{s.full_name}</span>
              <Pill tone={s.class_name ? "grey" : "amber"}>{s.class_name ?? "No class"}</Pill>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
