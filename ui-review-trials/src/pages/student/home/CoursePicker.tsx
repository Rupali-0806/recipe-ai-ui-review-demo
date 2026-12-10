// The one course box on every look's home. A switch at the top picks the course
// (Computational Thinking, AI Explorer, and any course the school added); under
// it a search, and the course's chapters (Fractions, Angles, Data Handling… for
// CT; for AI Explorer a second switch between Classification and Regression). Tapping a chapter opens its topics;
// tapping a topic begins it, or resumes it where the student left off.
//   No grade filter (each class is assigned its courses); the chapter holding
//   the student's next lesson starts open.
//   Searching shows every matching topic at once, with its chapter.
// The box takes each look's style; rows use the k-* tokens.
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, Lock, Play, RotateCcw, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoadError } from "@/components/ui/LoadError";
import { GuideStrip, matches } from "@/pages/student/junior/ModuleBox";
import { useUiTheme, type UiKind } from "@/theme/UiTheme";
import type { Status } from "@/ui/junior/kit";
import { MODULE_ICON, topicIcon, type Icon, type Tone } from "@/ui/junior/topicIcons";
import type { HomeData } from "./useHomeData";

const tone = (t: Tone, part: "" | "-soft" | "-lip" | "-ink" = "") => `rgb(var(--k-${t}${part}))`;
/** Text on a filled tone: dark on the mustard primary and the sun yellow, white on the others. */
const onTone = (t: string) => (t === "primary" || t === "sun" ? "rgb(var(--k-on-primary))" : "#fff");
const gradeOf = (id: string) => Number(id.match(/^G(\d+)/)?.[1] ?? 0);

type Topic = { id: string; code: string; title: string; chapter: string; grade: number; status: Status; to: string; kind: "lesson" | "experiment" };
type Course = { key: string; title: string; short: string; icon: Icon; t: Tone; locked: boolean; topics: Topic[]; unit: string; grades: boolean };

/** Each look's box frame. */
const FRAME: Record<UiKind, { className: string; style?: React.CSSProperties }> = {
  junior: { className: "k-card !rounded-[28px]" },
  middle: { className: "border-[2.5px] border-[rgb(var(--m-line))] bg-k-surface", style: { borderRadius: 24, boxShadow: "7px 7px 0 rgb(var(--m-shadow))" } },
  senior: { className: "rounded-[24px] border border-k-border bg-k-surface/90 backdrop-blur-xl", style: { boxShadow: "var(--k-card-shadow)" } },
};

/** Grade-specific versions of an experiment (target-g6 … target-g10) sit right after the
 *  experiment they build on (target), in grade order, instead of wherever the catalog put them. */
function byGrade<T extends { id: string; grade: number }>(list: T[]): T[] {
  const graded = list.filter((e) => e.grade > 0).sort((a, b) => a.grade - b.grade);
  const out = list.filter((e) => !(e.grade > 0));
  const baseOf = (id: string) => id.replace(/-g\d+$/, "");
  for (const base of [...new Set(graded.map((e) => baseOf(e.id)))].reverse()) {
    const at = out.findIndex((e) => e.id === base);
    out.splice(at === -1 ? out.length : at + 1, 0, ...graded.filter((e) => baseOf(e.id) === base));
  }
  return out;
}

const AI_CHAPTER: Record<"C" | "R", string> = { C: "Classification", R: "Regression" };
const AI_HINT: Record<string, string> = { Classification: "Sort things into groups", Regression: "Predict a number" };

// ── Pieces ───────────────────────────────────────────────────────────────────

function CourseSwitch({ courses, value, onChange }: { courses: Course[]; value: string; onChange: (k: string) => void }) {
  return (
    <div role="tablist" aria-label="Course" className="flex w-full gap-1 overflow-x-auto rounded-full bg-k-surface-2 p-1 sm:w-auto">
      {courses.map((c) => {
        const on = c.key === value;
        const I = c.icon;
        return (
          <button key={c.key} type="button" role="tab" aria-selected={on} onClick={() => onChange(c.key)}
            className={`relative flex h-11 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 font-kid text-copy font-semibold transition-colors sm:flex-none ${on ? "" : "text-k-ink-soft hover:text-k-ink"}`}>
            {on && <motion.span layoutId="course-switch" className="absolute inset-0 rounded-full" style={{ background: tone(c.t) }} transition={{ type: "spring", stiffness: 480, damping: 38 }} />}
            <span className="relative inline-flex items-center gap-2" style={on ? { color: onTone(c.t) } : undefined}>
              <I weight="duotone" size={20} color={on ? onTone(c.t) : tone(c.t, "-lip")} />
              <span className="sm:hidden">{c.short}</span><span className="hidden sm:inline">{c.title}</span>
              {c.locked && <Lock className="h-3.5 w-3.5" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function StatusMark({ status }: { status: Status }) {
  if (status === "completed") return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-k-mint text-white" title="Done"><Check className="h-4 w-4" strokeWidth={3.2} /><span className="sr-only">Done</span></span>;
  if (status === "in_progress") return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-k-sun-soft" title="In progress"><span className="h-3 w-3 rounded-full bg-k-sun" /><span className="sr-only">In progress</span></span>;
  return <span className="h-8 w-8 shrink-0 rounded-full bg-k-surface" style={{ boxShadow: "inset 0 0 0 2px rgb(var(--k-border))" }} title="Not started"><span className="sr-only">Not started</span></span>;
}

function TopicRow({ tp, t, showChapter, n }: { tp: Topic; t: Tone; showChapter?: boolean; n?: number }) {
  const navigate = useNavigate();
  const verb = tp.status === "in_progress" ? "Resume" : tp.status === "completed" ? "Review" : "Start";
  const VerbIcon = tp.status === "completed" ? RotateCcw : Play;
  return (
    <li>
      <button type="button" onClick={() => navigate(tp.to)} aria-label={`${verb} ${tp.title}`}
        className="group flex w-full items-center gap-3 rounded-[16px] px-3 py-2.5 text-left transition-colors hover:bg-k-surface-2">
        <StatusMark status={tp.status} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-kid text-copy font-semibold text-k-ink">{tp.title}</span>
          <span className="block truncate text-cap font-semibold text-k-ink-soft">{n ? `Lesson ${n} · ` : ""}{showChapter ? `${tp.chapter} · ` : ""}{tp.code}</span>
        </span>
        <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-meta font-bold transition-colors"
          style={tp.status === "not_started" ? { background: tone(t, "-soft"), color: tone(t, "-lip") } : tp.status === "in_progress" ? { background: tone(t), color: onTone(t) } : { color: "rgb(var(--k-ink-soft))" }}>
          <VerbIcon className={`h-3.5 w-3.5 ${VerbIcon === Play ? "fill-current" : ""}`} />{verb}
        </span>
      </button>
    </li>
  );
}

function Chapter({ name, topics, t, open, onToggle, icon: I }: { name: string; topics: Topic[]; t: Tone; open: boolean; onToggle: () => void; icon: Icon }) {
  const done = topics.filter((x) => x.status === "completed").length;
  const started = topics.some((x) => x.status === "in_progress");
  const pct = topics.length ? Math.round((100 * done) / topics.length) : 0;
  const finished = topics.length > 0 && done === topics.length;
  return (
    <li className={`overflow-hidden rounded-[20px] bg-k-surface transition-shadow ${open ? "lg:col-span-2" : ""}`}
      style={{ boxShadow: open ? `inset 0 0 0 2px ${tone(t)}, 0 14px 30px -24px rgb(var(--k-ink) / 0.5)` : "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-k-surface-2">
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px]" style={{ background: tone(t, "-soft") }}>
          <I weight="duotone" size={26} color={tone(t, "-lip")} />
          {finished && <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-k-mint text-white ring-2 ring-[rgb(var(--k-surface))]"><Check className="h-3 w-3" strokeWidth={3.4} /></span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-kid text-lead font-bold text-k-ink">{name}</span>
            {started && !finished && <span className="shrink-0 rounded-full bg-k-sun-soft px-2 py-0.5 text-cap font-bold text-k-sun-ink">In progress</span>}
          </span>
          <span className="mt-2 flex items-center gap-2.5">
            <span className="h-2 min-w-0 max-w-[220px] flex-1 overflow-hidden rounded-full bg-k-surface-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${name} progress`}>
              <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: finished ? "rgb(var(--k-mint))" : tone(t) }} />
            </span>
            <span className="shrink-0 text-cap font-semibold tabular-nums text-k-ink-soft">{done}/{topics.length} · {pct}%</span>
          </span>
        </span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${open ? "" : "bg-k-surface-2"}`} style={open ? { background: tone(t), color: onTone(t) } : undefined}>
          <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : "text-k-ink-soft"}`} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
            {/* The lessons, numbered in order, two to a row on wider screens. */}
            <ul className="relative border-t-[1.5px] border-k-border p-2 sm:grid sm:grid-cols-2 sm:gap-x-2">
              {topics.map((tp, i) => <TopicRow key={tp.id} tp={tp} t={t} n={topics.length > 1 ? i + 1 : undefined} />)}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

/** An experiment as a card: its picture, its name, where the student is, and one button. */
function ExperimentCard({ tp, t }: { tp: Topic; t: Tone }) {
  const navigate = useNavigate();
  const verb = tp.status === "in_progress" ? "Resume" : tp.status === "completed" ? "Review" : "Start";
  const VerbIcon = tp.status === "completed" ? RotateCcw : Play;
  const I = topicIcon(tp.id, tp.chapter, "experiment");
  return (
    <li>
      <button type="button" onClick={() => navigate(tp.to)} aria-label={`${verb} ${tp.title}`}
        className="group flex h-full w-full items-center gap-3.5 rounded-[18px] bg-k-surface p-3.5 text-left transition-[box-shadow,transform] hover:-translate-y-0.5"
        style={{ boxShadow: tp.status === "in_progress" ? `inset 0 0 0 2px ${tone(t)}` : "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px]" style={{ background: tone(t, "-soft") }}>
          <I weight="duotone" size={26} color={tone(t, "-lip")} />
          {tp.status === "completed" && <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-k-mint text-white ring-2 ring-[rgb(var(--k-surface))]"><Check className="h-3 w-3" strokeWidth={3.4} /></span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-kid text-copy font-bold leading-snug text-k-ink">{tp.title}</span>
          <span className="mt-0.5 block truncate text-cap font-semibold text-k-ink-soft">
            {tp.status === "in_progress" ? "In progress" : tp.status === "completed" ? "Done" : "Not started"}{tp.grade ? ` · ${tp.code}` : ""}
          </span>
        </span>
        <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-meta font-bold transition-colors"
          style={tp.status === "not_started" ? { background: tone(t, "-soft"), color: tone(t, "-lip") } : tp.status === "in_progress" ? { background: tone(t), color: onTone(t) } : { color: "rgb(var(--k-ink-soft))" }}>
          <VerbIcon className={`h-3.5 w-3.5 ${VerbIcon === Play ? "fill-current" : ""}`} />{verb}
        </span>
      </button>
    </li>
  );
}

/** A grade's heading over its chapters: the grade, and how much of it is done. */
function GradeHeading({ grade, topics }: { grade: number; topics: Topic[] }) {
  const done = topics.filter((x) => x.status === "completed").length;
  return (
    <div className="mb-2.5 mt-1 flex items-center gap-3 px-1">
      <span className="font-kid text-copy font-bold text-k-ink">Grade {grade}</span>
      <span className="h-px flex-1 bg-k-border" aria-hidden="true" />
      <span className="text-cap font-semibold tabular-nums text-k-ink-soft">{done} of {topics.length} lessons done</span>
    </div>
  );
}

// ── The box ──────────────────────────────────────────────────────────────────

function CourseBody({ c, d, nextId }: { c: Course; d: HomeData; nextId?: string }) {
  // No grade filter: a school assigns each class its courses, so the student sees all of them.
  // Chapters are grouped by grade and unit (a unit name can repeat across grades); the grade
  // is shown on a chapter only when the course spans more than one.
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const manyGrades = c.grades && new Set(c.topics.map((x) => x.grade).filter(Boolean)).size > 1;
  const chapters = useMemo(() => {
    const m = new Map<string, Topic[]>();
    c.topics.forEach((x) => { const k = `${x.grade}|${x.chapter}`; m.set(k, [...(m.get(k) ?? []), x]); });
    // Grade by grade, keeping the course's own chapter order within a grade.
    return [...m.entries()].map(([k, topics]) => ({ key: k, name: topics[0].chapter, grade: topics[0].grade, topics }))
      .sort((x, y) => x.grade - y.grade);
  }, [c.topics]);
  const grades = useMemo(() => {
    const out: { grade: number; list: typeof chapters }[] = [];
    chapters.forEach((ch) => { const last = out[out.length - 1]; if (last && last.grade === ch.grade) last.list.push(ch); else out.push({ grade: ch.grade, list: [ch] }); });
    return out;
  }, [chapters]);
  const [open, setOpen] = useState<Set<string>>(() => {
    const here = c.topics.find((x) => x.id === nextId) ?? c.topics.find((x) => x.status === "in_progress");
    return new Set(here ? [`${here.grade}|${here.chapter}`] : []);
  });
  const toggle = (name: string) => setOpen((s) => { const n = new Set(s); if (n.has(name)) n.delete(name); else n.add(name); return n; });
  const found = searching ? c.topics.filter((x) => matches(query, `${x.title} ${x.code} ${x.chapter} grade ${x.grade}`)) : [];
  // AI Explorer (and experiment courses a school adds): a second switch between
  // Classification and Regression, opening on the type of the experiment the student is on.
  const experiments = c.topics.length > 0 && c.topics.every((x) => x.kind === "experiment");
  const types = experiments ? (Object.values(AI_CHAPTER) as string[]).filter((n) => c.topics.some((x) => x.chapter === n)) : [];
  const [type, setType] = useState<string>(() => {
    const here = c.topics.find((x) => x.id === nextId) ?? c.topics.find((x) => x.status === "in_progress");
    return here && types.includes(here.chapter) ? here.chapter : types[0] ?? "";
  });
  const ofType = c.topics.filter((x) => x.chapter === type);
  const g = d.guideOf(c.key);

  if (c.locked) return (
    <div className="flex flex-col items-center gap-2 rounded-[22px] border-2 border-dashed border-k-border px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: tone(c.t, "-soft") }}><Lock className="h-6 w-6" style={{ color: tone(c.t, "-lip") }} /></span>
      <p className="font-kid text-lg font-semibold text-k-ink">This course is locked</p>
      <p className="max-w-sm text-sm font-semibold text-k-ink-soft">Your school can unlock {c.title}. Ask your teacher.</p>
    </div>
  );

  return (
    <div>
      {g && <GuideStrip moduleKey={g.moduleKey} t={c.t} done={g.done} />}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex h-12 flex-1 items-center gap-2.5 rounded-full bg-k-surface px-4 transition-shadow focus-within:shadow-[0_0_0_4px_rgb(var(--k-primary)/0.14)]" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>
          <Search className="h-[18px] w-[18px] shrink-0 text-k-ink-soft" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${c.topics.length} ${c.unit}`} aria-label={`Search ${c.title}`}
            onKeyDown={(e) => { if (e.key === "Escape") setQuery(""); }}
            className="h-full min-w-0 flex-1 bg-transparent text-copy font-medium text-k-ink outline-none placeholder:text-k-ink-faint [&::-webkit-search-cancel-button]:hidden" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-k-ink-faint hover:text-k-ink"><X className="h-4 w-4" /></button>}
        </label>
      </div>

      {experiments && types.length > 0 && !searching && (
        <div role="tablist" aria-label="Kind of experiment" className="mb-4 grid grid-cols-2 gap-1 rounded-[18px] bg-k-surface-2 p-1">
          {types.map((n) => {
            const on = n === type;
            const done = c.topics.filter((x) => x.chapter === n && x.status === "completed").length;
            const total = c.topics.filter((x) => x.chapter === n).length;
            return (
              <button key={n} type="button" role="tab" aria-selected={on} onClick={() => setType(n)}
                className={`relative rounded-[14px] px-3 py-2.5 text-left transition-colors ${on ? "" : "hover:bg-k-surface/60"}`}>
                {on && <motion.span layoutId="ai-type" className="absolute inset-0 rounded-[14px] bg-k-surface" style={{ boxShadow: `inset 0 0 0 2px ${tone(c.t)}` }} transition={{ type: "spring", stiffness: 480, damping: 38 }} />}
                <span className="relative block font-kid text-copy font-bold" style={{ color: on ? tone(c.t, "-lip") : "rgb(var(--k-ink-soft))" }}>{n}</span>
                <span className="relative block text-cap font-semibold text-k-ink-soft">{AI_HINT[n] ?? ""} · {done} of {total} done</span>
              </button>
            );
          })}
        </div>
      )}

      {searching ? (
        found.length
          ? <ul className="rounded-[20px] p-1" style={{ boxShadow: "inset 0 0 0 1.5px rgb(var(--k-border))" }}>{found.map((tp) => <TopicRow key={tp.id} tp={tp} t={c.t} showChapter />)}</ul>
          : <p className="py-10 text-center font-semibold text-k-ink-soft">Nothing matches “{query.trim()}”.</p>
      ) : experiments && types.length ? (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {ofType.map((tp) => <ExperimentCard key={tp.id} tp={tp} t={c.t} />)}
        </ul>
      ) : chapters.length ? (
        <div className="grid gap-5">
          {grades.map(({ grade, list }) => (
            <section key={grade} aria-label={manyGrades ? `Grade ${grade}` : undefined}>
              {manyGrades && <GradeHeading grade={grade} topics={list.flatMap((ch) => ch.topics)} />}
              <ul className="grid gap-2.5 lg:grid-cols-2">
                {list.map((ch) => (
                  <Chapter key={ch.key} name={ch.name} topics={ch.topics} t={c.t} open={open.has(ch.key)} onToggle={() => toggle(ch.key)}
                    icon={topicIcon(ch.topics[0].id, ch.name, ch.topics[0].kind)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : <p className="py-10 text-center font-semibold text-k-ink-soft">No {c.unit} here yet. Check back soon!</p>}
    </div>
  );
}

export function CoursePicker({ d }: { d: HomeData }) {
  const { kind: k } = useUiTheme();
  const frame = FRAME[k ?? "junior"];
  const courses: Course[] = useMemo(() => [
    {
      key: "ct", title: "Computational Thinking", short: "CT", icon: MODULE_ICON.ct, t: "primary", locked: d.ctLocked, unit: "lessons", grades: true,
      topics: d.capsules.map((x) => ({ id: x.id, code: x.code, title: x.title, chapter: x.unit || "Lessons", grade: gradeOf(x.id), status: x.status, to: `/student/ct/${x.id}`, kind: "lesson" as const })),
    },
    {
      key: "ai_explorer", title: "AI Explorer", short: "AI Explorer", icon: MODULE_ICON.ai_explorer, t: "teal", locked: d.aiLocked, unit: "experiments", grades: false,
      topics: byGrade(d.experiments).map((e) => ({ id: e.id, code: e.grade ? `Grade ${e.grade} version` : e.id, title: e.title, chapter: AI_CHAPTER[e.type], grade: e.grade, status: e.status, to: `/student/ai-explorer/${e.id}`, kind: "experiment" as const })),
    },
    ...d.extra.map((m, i): Course => {
      const t: Tone = (["sky", "coral", "mint", "sun"] as Tone[])[i % 4];
      const isAI = m.style === "ai_explorer";
      return {
        key: m.key, title: m.title, short: m.title, icon: topicIcon("", undefined, isAI ? "experiment" : "lesson"), t, locked: !m.assigned,
        unit: isAI ? "experiments" : "lessons", grades: !isAI,
        topics: (m.topics ?? []).map((tp) => isAI
          ? { id: tp.code, code: tp.code, title: tp.title, chapter: tp.kind === "class" ? AI_CHAPTER.C : AI_CHAPTER.R, grade: 0, status: "not_started" as Status, to: `/student/ai-explorer/${tp.code}`, kind: "experiment" as const }
          : { id: tp.code, code: `Grade ${tp.grade}`, title: tp.title, chapter: tp.unit ?? m.title, grade: tp.grade ?? 0, status: d.lessonStatus(tp.code), to: `/student/ct/${tp.code}`, kind: "lesson" as const }),
      };
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [d.capsules, d.experiments, d.extra, d.ctLocked, d.aiLocked]);

  // Open on the course of the student's next step (or one they came back from).
  const [key, setKey] = useState<string>(() => (d.fromExplorer || d.next?.kind === "experiment" ? "ai_explorer" : "ct"));
  useEffect(() => { if (d.fromExplorer) setKey("ai_explorer"); }, [d.fromExplorer]);
  const c = courses.find((x) => x.key === key) ?? courses[0];
  const done = c.topics.filter((x) => x.status === "completed").length;

  return (
    <motion.section id="courses" aria-label="My courses" className={`scroll-mt-24 overflow-hidden ${frame.className}`} style={frame.style}
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
      <div className="flex flex-col gap-3 border-b-[1.5px] border-k-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <CourseSwitch courses={courses} value={c.key} onChange={setKey} />
        {!c.locked && (
          <p className="flex items-center gap-1.5 px-1 text-ui font-semibold text-k-ink-soft">
            <b className="font-kid text-k-ink">{done}</b> of {c.topics.length} {c.unit} done
          </p>
        )}
      </div>
      <div className="p-4 sm:p-5">
        {d.loadFailed ? <LoadError what="your courses" onRetry={d.retry} /> : <CourseBody key={c.key} c={c} d={d} nextId={d.next?.id} />}
      </div>
    </motion.section>
  );
}
