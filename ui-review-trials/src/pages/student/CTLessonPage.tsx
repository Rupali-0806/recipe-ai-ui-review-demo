// Hosts one of the 63 Computational Thinking lessons (grades 5–8) from the
// standalone "Little by Little" interactive maths player (the grade5-integers
// folder in the repo root). Its files live at /tools/ct-lessons/ (public/),
// copied from that folder with a small patch to js/app.js:
//   ?embed=1      — returning to the player's own home page (Back to all
//                   lessons / Back to chapter / the brand link) posts
//                   { type: "ct-lessons:exit" } so we navigate back here.
//   ?owner=<sid>  — progress is saved per student under
//                   localStorage "ivm:v1:<sid>:<lesson id>", so the home page
//                   can show Start / Continue / Review for each tile.
//   ?next=mathlab|quiz — the cover and end screen offer the lesson's next
//                   step: its MathLab, or (for lessons without one) its quiz.
// Each lesson deep-links via the player's own #/<lesson id> route. Every
// lesson then flows Lesson → MathLab → Quiz (Lesson → Quiz for the 9 lessons
// without a MathLab); the shared header shows that path and moves along it.
// Opening a lesson and finishing it are reported to the server, so teachers
// and parents see progress (see api/portal reportLessonProgress).
import { FastForward, FlaskConical, ListChecks, ListOrdered, PlayCircle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { reportLessonProgress } from "@/api/portal";
import { useAuth } from "@/context/AuthContext";
import { LessonHeader, LessonSteps } from "@/components/lesson/LessonHeader";
import { PageBackdrop } from "@/components/ui/PageBackdrop";
import { RaiLoader } from "@/components/ui/RaiLoader";
import { hasMathLab, loadMathLab } from "@/features/mathlab/data";
import { readMathLab } from "@/features/mathlab/store";
import { findLesson, type CTLesson } from "@/features/ct/catalog";
import { useGenerated } from "@/features/generated/registry";
import { readQuizRecord } from "@/features/ct-quiz/store";
import { furthest, patchLessonRow, serverLessonStatus } from "@/features/progress/server";
import { AskRio, frameText } from "@/features/doubts/AskRio";
import { useNewLook } from "@/theme/UiTheme";
import { useFrameSkin } from "@/ui/junior/frameSkin";
import { Rio, type RioMood } from "@/ui/junior/Rio";

export type { CTLesson } from "@/features/ct/catalog";
export { CT_LESSONS } from "@/features/ct/catalog";

// The lesson player's own state on this device, merged with what the server
// has (so lessons done on another device show too). On the device, a lesson
// counts as begun once its saved frame has moved past the opening frame,
// mirroring the player's "started" test in renderHome().
export function ctLessonProgress(owner: string, id: string): "not_started" | "in_progress" | "completed" {
  return furthest(localLessonProgress(owner, id), serverLessonStatus(id));
}

export function localLessonProgress(owner: string, id: string): "not_started" | "in_progress" | "completed" {
  try {
    const st = JSON.parse(localStorage.getItem(`ivm:v1:${owner}:${id}`) ?? "null");
    if (!st) return "not_started";
    if (st.complete) return "completed";
    const start = id.includes(".") ? `${id.replace(".", "-")}-ENTRY` : `${id}-F01`;
    return st.frame && st.frame !== start ? "in_progress" : "not_started";
  } catch {
    return "not_started";
  }
}

export type CTStage = "lesson" | "mathlab" | "quiz";

/** Demo builds: the lesson header offers a skip straight to the next step (MathLab, or the quiz). Set false to remove. */
export const DEMO_SKIP_AHEAD = true;

/** How far this student is through each stage of a lesson, from on-device state. */
function useStageDone(lesson: CTLesson, owner: string) {
  const [mathlab, setMathlab] = useState<{ solved: number; total: number } | null>(null);
  useEffect(() => {
    if (!hasMathLab(lesson.id)) { setMathlab(null); return; }
    const solved = readMathLab(owner, lesson.id).solved.length;
    loadMathLab(lesson.id).then((s) => setMathlab({ solved, total: s?.problems.length ?? 0 })).catch(() => setMathlab(null));
  }, [lesson.id, owner]);
  return {
    lesson: ctLessonProgress(owner, lesson.id) === "completed",
    mathlab: !!mathlab && mathlab.total > 0 && mathlab.solved >= mathlab.total,
    quiz: (readQuizRecord(owner, lesson.id)?.attempts ?? 0) > 0,
  };
}

/** The single header shared by a lesson, its MathLab and its quiz: Back, the
 *  lesson title, the Lesson → MathLab → Quiz path (current step highlighted,
 *  finished steps ticked, the next step glowing once this one is done),
 *  practice links and, on the lesson, the player's Chapters menu. Width-
 *  matched to the lesson card (full width, 16px gutters). */
export function CTLessonHeader({ lesson, mode, onChapters, lessonEnded = false, stepDone = false, extra }: {
  lesson: CTLesson; mode: CTStage; onChapters?: () => void;
  /** More actions at the end of the header (the junior look puts Ask Rio here). */
  extra?: ReactNode;
  /** The lesson reached its end screen: the next step glows. */
  lessonEnded?: boolean;
  /** The current step (MathLab) is finished: the next step glows. */
  stepDone?: boolean;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const done = useStageDone(lesson, resolveStudentId(user));
  const stages: { id: CTStage; label: string; icon: typeof PlayCircle; to: string }[] = [
    { id: "lesson", label: "Lesson", icon: PlayCircle, to: `/student/ct/${lesson.id}` },
    ...(hasMathLab(lesson.id) ? [{ id: "mathlab" as CTStage, label: "MathLab", icon: FlaskConical, to: `/student/ct/${lesson.id}/mathlab` }] : []),
    { id: "quiz", label: "Quiz", icon: ListChecks, to: `/student/ct/${lesson.id}/quiz` },
  ];
  const at = stages.findIndex((s) => s.id === mode);
  const junior = useNewLook();
  const glowNext = (mode === "lesson" && lessonEnded) || stepDone;

  return (
    <LessonHeader eyebrow={`${lesson.module ?? "Computational Thinking"} · Grade ${lesson.grade} · ${lesson.unit}`} code={lesson.id} title={lesson.title}>
      {/* Lesson → MathLab → Quiz */}
      <LessonSteps current={at} steps={stages.map((s, i) => {
        const glow = glowNext && i === at + 1;
        return { id: s.id, label: glow ? `Continue to ${s.label}` : s.label, icon: s.icon, done: done[s.id], glow, onClick: () => navigate(s.to) };
      })} />

      {DEMO_SKIP_AHEAD && mode === "lesson" && stages[at + 1] && (() => {
        const nextStage = stages[at + 1];
        return junior ? (
          <button type="button" onClick={() => navigate(nextStage.to)} className="k-btn k-btn-sm k-btn-sun !h-11 !rounded-full shrink-0" title={`Skip to ${nextStage.label}`}>
            <FastForward className="h-4 w-4 fill-current" /> <span className="hidden sm:inline">Skip to {nextStage.label}</span>
          </button>
        ) : (
          <button type="button" onClick={() => navigate(nextStage.to)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold border"
            style={{ background: "#fef3c7", borderColor: "rgba(161,98,7,0.25)", color: "#a16207" }} title={`Skip to ${nextStage.label}`}>
            <FastForward className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Skip to {nextStage.label}</span>
          </button>
        );
      })()}
      {onChapters && junior && (
        <button type="button" onClick={onChapters} className="k-btn k-btn-ghost k-btn-sm !h-11 !rounded-full shrink-0" aria-label="Chapters">
          <ListOrdered className="h-4 w-4 text-k-primary-ink" /> <span className="hidden sm:inline">Chapters</span>
        </button>
      )}
      {onChapters && !junior && (
        <button type="button" onClick={onChapters}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold border"
          style={{ background: "rgba(255,255,255,0.7)", borderColor: "rgba(31,36,64,0.08)", color: "#1F2440" }}>
          <ListOrdered className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Chapters</span>
        </button>
      )}
      {extra}
    </LessonHeader>
  );
}

export function LessonLoading({ error }: { error?: string | null }) {
  const navigate = useNavigate();
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center gap-3">
      <PageBackdrop />
      {error ? (
        <>
          <p className="relative z-10 font-semibold text-center px-6" style={{ color: "#1F2440" }}>{error}</p>
          <button type="button" onClick={() => navigate("/student/home")} className="relative z-10 text-sm font-bold underline" style={{ color: "#7d6fea" }}>
            Back to home
          </button>
        </>
      ) : (
        <RaiLoader label="Getting your lesson ready…" className="relative z-10" />
      )}
    </div>
  );
}

export function LessonNotFound() {
  const navigate = useNavigate();
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center gap-3">
      <PageBackdrop />
      <p className="relative z-10 font-semibold" style={{ color: "#1F2440" }}>That lesson doesn’t exist.</p>
      <button type="button" onClick={() => navigate("/student/home")} className="relative z-10 text-sm font-bold underline" style={{ color: "#7d6fea" }}>
        Back to home
      </button>
    </div>
  );
}

export function CTLessonPage() {
  const { capsuleId = "" } = useParams<{ capsuleId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const gen = useGenerated(capsuleId);
  const lesson = findLesson(capsuleId);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  useFrameSkin(iframeRef);
  const junior = useNewLook();
  const [ended, setEnded] = useState(false);
  const [ready, setReady] = useState(false);
  // Rio sits at the top of the lesson's side column (the player's #rioSlot) and follows the lesson: it talks while the
  // lesson speaks, thinks while it is the student's turn, rests while paused, and cheers a right answer.
  const [rioSlot, setRioSlot] = useState<HTMLElement | null>(null);
  const [rioMood, setRioMood] = useState<RioMood>("idle");
  const cheering = useRef(0), pending = useRef<RioMood>("idle");
  useEffect(() => { setEnded(false); setReady(false); setRioSlot(null); }, [capsuleId]);

  // The Rai loader stays over the player until its lesson has loaded (the player
  // fetches the lesson from the database first).
  const watchReady = () => {
    let tries = 0;
    const t = window.setInterval(() => {
      tries++;
      try {
        // Ready once its cover or the lesson itself is on screen (or it reports an error).
        const doc = iframeRef.current?.contentDocument;
        const shown = doc?.querySelector("#cover:not([hidden]), #player:not([hidden])") || doc?.getElementById("lessonNote")?.textContent;
        if (shown || tries > 75) { setReady(true); setRioSlot(doc?.getElementById("rioSlot") ?? null); window.clearInterval(t); }
      } catch { setReady(true); window.clearInterval(t); }
    }, 200);
  };

  // What the student is looking at, for Ask Rai: the scene's narration and everything visible in the player.
  type Player = { Capsule?: { state: () => { frame?: string; type?: string; phase?: string }; graph: () => { frames: Record<string, { say?: unknown; title?: string }> }; pause: () => void } };
  const player = () => iframeRef.current?.contentWindow as (Window & Player) | null;
  const screen = () => {
    const out: string[] = [];
    try {
      const c = player()?.Capsule;
      const st = c?.state();
      const f = st?.frame ? c?.graph().frames[st.frame] : null;
      if (st) out.push(`Lesson player: scene ${st.frame ?? "cover"} (${st.type ?? ""}), ${st.phase === "input" ? "waiting for the student's answer" : st.phase ?? ""}.`);
      if (typeof f?.say === "string") out.push(`What the narrator is saying in this scene: ${f.say}`);
    } catch { /* the player isn't ready */ }
    const visible = frameText(iframeRef.current, "#player:not([hidden])") || frameText(iframeRef.current);
    out.push("Visible on the screen:\n" + visible);
    return out.join("\n");
  };

  // Opening the lesson counts as starting it (the server only ever moves progress forward).
  useEffect(() => {
    if (lesson && user?.role === "student") reportLessonProgress(lesson.id, "in_progress").catch(() => null);
  }, [lesson, user?.role]);

  // The player asks to leave (its own home page) or, from its cover or end
  // screen, to go on to this lesson's MathLab or quiz.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !lesson) return;
      if (e.data?.type === "ct-lessons:rio") {
        const mood = e.data.mood as RioMood;
        // A cheer plays out for a moment before the next mood (usually the lesson talking again) takes over.
        if (mood === "cheer") {
          setRioMood("cheer"); window.clearTimeout(cheering.current);
          cheering.current = window.setTimeout(() => { cheering.current = 0; setRioMood(pending.current); }, 1800);
        } else { pending.current = mood; if (!cheering.current) setRioMood(mood); }
      }
      if (e.data?.type === "ct-lessons:exit") navigate("/student/home");
      if (e.data?.type === "ct-lessons:mathlab") navigate(`/student/ct/${lesson.id}/mathlab`);
      if (e.data?.type === "ct-lessons:quiz") navigate(`/student/ct/${lesson.id}/quiz`);
      if (e.data?.type === "ct-lessons:ended") {
        setEnded(true);
        if (user?.role === "student") {
          reportLessonProgress(lesson.id, e.data.complete ? "completed" : "in_progress")
            .then((r) => patchLessonRow(lesson.id, { lesson_status: r.progress.lesson_status })).catch(() => null);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [navigate, lesson, user?.role]);

  if (gen.loading || gen.error) return <LessonLoading error={gen.error} />;
  if (!lesson) return <LessonNotFound />;

  // The player loads the lesson from the database (&gen=1); generated topics also speak in the app's Kokoro voice.
  const src = `/tools/ct-lessons/index.html?embed=1&gen=1&next=${hasMathLab(lesson.id) ? "mathlab" : "quiz"}`
    + `&owner=${encodeURIComponent(sid)}#/${lesson.id}`;

  // One header and one backdrop: in embed mode the player drops its own
  // background and masthead (see the body.embed rules in the shared lesson
  // canvas, public/tools/canvas/canvas.css), so its lesson card sits directly
  // on this page's backdrop.
  // Ask Rio: in the header for the junior look (so the lesson can fill the screen), floating otherwise.
  const askRio = (inline: boolean) => (
    <AskRio inline={inline} lesson={`${lesson.title} (Grade ${lesson.grade}, ${lesson.unit})`} topicCode={lesson.id} screen={screen}
        onOpen={() => { try { player()?.Capsule?.pause(); } catch { /* not ready */ } }} />
  );

  const openChapters = () =>
    iframeRef.current?.contentWindow?.postMessage({ type: "ct-lessons:chapters" }, window.location.origin);

  return (
    <div className="relative h-screen h-[100dvh] overflow-hidden flex flex-col">
      <PageBackdrop />
      <CTLessonHeader lesson={lesson} mode="lesson" onChapters={openChapters} lessonEnded={ended} extra={junior ? askRio(true) : undefined} />
      <div className="relative z-10 w-full flex-1 min-h-0">
        <iframe
          ref={iframeRef}
          key={lesson.id}
          title={lesson.title}
          src={src}
          allow="autoplay; fullscreen"
          onLoad={watchReady}
          className="w-full h-full border-0"
          style={{ background: "transparent", colorScheme: "normal" }}
        />
        {!ready && <div className="absolute inset-0 flex items-center justify-center"><RaiLoader label="Getting your lesson ready…" /></div>}
        {rioSlot && createPortal(<Rio mood={rioMood} size={150} />, rioSlot)}
      </div>
      {!junior && askRio(false)}
    </div>
  );
}
