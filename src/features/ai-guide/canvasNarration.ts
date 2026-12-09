// Rio teaching an AI Explorer experiment on the shared lesson canvas
// (public/tools/canvas, mounted by public/tools/ai-explorer/canvas-bridge.js).
// Her lesson (lesson.ts) plays here through the LessonRunner; what she is
// saying, where the lesson is and the dock's state go to the canvas as
// `canvas:view`, and the student's controls come back as `canvas:control`.
// The cover holds the experiment until the student presses Start (which is
// also the tap that lets the browser play her voice), and pausing holds it
// still: Rio stops talking and the experiment's timers and animations wait.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { AGENT } from "@/features/agent/agent";
import { stagesFor, stageOf, isFocusedExperiment, type ExplorerState, type Target } from "./lesson";
import { LessonRunner, type RunnerView } from "./lessonRunner";
import { GRADE_FLOWS } from "./gradeLesson";
import type { AIModuleGuide } from "./types";

type Tone = "teach" | "turn" | "right" | "retry";

/** What kind of moment it is, for the colour of the canvas's heading chip. */
function toneOf(game: ExplorerState | null, view: RunnerView | null): Tone {
  if (game?.g?.answered) return game.g.answerOk ? "right" : "retry";
  if (game?.phase === "reveal" && game.close != null) return game.close ? "right" : "retry";
  if (game?.phase === "evaluate" && game.good != null) return game.good ? "right" : "retry";
  return view?.yourTurn ? "turn" : "teach";
}

export function useCanvasNarration({ frame, guide, game, title }: {
  frame: RefObject<HTMLIFrameElement | null>;
  guide: AIModuleGuide | null;
  game: ExplorerState | null;
  title: string;
}) {
  const runner = useRef<LessonRunner | null>(null);
  const [view, setView] = useState<RunnerView | null>(null);
  const [started, setStarted] = useState(false);
  // Without a guide there is no runner, but the canvas can still pause the experiment.
  const [heldByStudent, setHeldByStudent] = useState(false);

  const post = useCallback((msg: object) => {
    frame.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, [frame]);

  // Rio points at part of the experiment and holds its controls while explaining.
  const pointRef = useRef((at: Target | null, lock: boolean, rows: number[]) => post({ type: "ai-explorer:guide", at, lock, rows }));
  pointRef.current = (at, lock, rows) => post({ type: "ai-explorer:guide", at, lock, rows });

  useEffect(() => {
    setStarted(false);
    if (!guide) return;
    const r = new LessonRunner(guide, (at, lock, rows) => pointRef.current(at, lock, rows), setView);
    runner.current = r;
    return () => { r.dispose(); runner.current = null; };
  }, [guide]);

  // She teaches along with the experiment once the student has started.
  useEffect(() => { if (started && game && !game.home) runner.current?.update(game); }, [started, game, guide]);

  // What the canvas shows.
  const sendView = useCallback(() => {
    const live = !!game && !game.home;
    const at = live ? stageOf(game) : 0;
    post({
      type: "canvas:view",
      view: {
        agentName: AGENT.name,
        cover: !started && live && guide
          ? { eyebrow: game?.grade ? `AI Explorer · Grade ${game.grade} · ${GRADE_FLOWS[game.grade]?.idea ?? ""}` : "AI Explorer · Experiment", title, text: `${guide.question} ${guide.story}`, start: "Start the experiment" }
          : null,
        line: view?.line ?? "",
        introCue: view?.introCue,
        introRole: view?.introRole,
        introReplay: view?.introReplay,
        introSession: view?.introSession,
        introDone: !!view?.introDone,
        demoCue: view?.demoCue ?? null,
        demoSeq: view?.demoSeq,
        speaking: !!view?.speaking,
        holding: !!view?.holding,
        yourTurn: guide ? !!view?.yourTurn : live,
        paused: guide ? !!view?.paused : heldByStudent,
        blocked: !!view?.blocked,
        muted: !!view?.muted,
        pace: view?.pace ?? 1,
        stage: live ? { index: at, count: stagesFor(game?.id, game?.grade).length, label: !game?.grade && isFocusedExperiment(game?.id) && game?.phase === "intro" ? "Meet the experiment" : stagesFor(game?.id, game?.grade)[at] } : null,
        tone: toneOf(game, view),
      },
    });
  }, [post, game, guide, started, title, view, heldByStudent]);
  useEffect(sendView, [sendView]);

  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let controls: AbortController | undefined;
    const listen = () => {
      controls?.abort();
      controls = new AbortController();
      iframe.contentDocument?.addEventListener("click", () => runner.current?.voice.unlockAudio(), {
        capture: true, signal: controls.signal,
      });
    };
    iframe.addEventListener("load", listen);
    listen();
    return () => { iframe.removeEventListener("load", listen); controls?.abort(); };
  }, [frame]);

  // The student's controls in the canvas's dock.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "canvas:control") return;
      const r = runner.current;
      switch (e.data.action as string) {
        case "ready": sendView(); break;
        case "start": setStarted(true); break;
        case "play":
          if (!r) setHeldByStudent(false);
          else if (r.voice.blocked) r.unblock();
          else r.resume();
          break;
        case "pause": if (r) r.pause(); else setHeldByStudent(true); break;
        case "replay": r?.repeat(); break;
        case "skip": r?.skip(); break;
        case "sound": if (r) r.setMuted(!r.voice.muted); break;
        case "pace": r?.cyclePace(); break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, sendView]);

  return { started };
}
