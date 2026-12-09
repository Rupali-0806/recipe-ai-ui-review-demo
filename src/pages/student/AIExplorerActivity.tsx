// Hosts one AI Explorer experiment (the static tool in public/tools/ai-explorer)
// on the shared lesson canvas, the same screen as a CT lesson: the experiment
// is on the board, Rio teaches in the narration bar, and the control dock
// plays, pauses, repeats, skips and paces her (see features/ai-guide/
// canvasNarration.ts). Deep-linking straight into one of its modules isn't
// part of the tool's public API, so the tool jumps in by clicking the same hub
// card a student would click by hand — `data-act="select" data-index="N"` is
// the tool's own click contract (see its explorer.js onClick handler).
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LessonHeader, LessonSteps } from "@/components/lesson/LessonHeader";
import { PastelBlobBackdrop } from "@/components/ui/PastelBlobBackdrop";
import { RaiLoader } from "@/components/ui/RaiLoader";
import { useCanvasNarration } from "@/features/ai-guide/canvasNarration";
import { stagesFor, stageOf, type ExplorerState } from "@/features/ai-guide/lesson";
import { AI_EXPLORER_MODULES, AI_TYPE } from "@/features/ai-guide/modules";
import type { AIModuleGuide } from "@/features/ai-guide/types";
import { useGenerated } from "@/features/generated/registry";
import { markExperiment } from "@/features/ai-guide/progress";
import { resolveStudentId } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { LessonLoading } from "@/pages/student/CTCapsuleActivity";

export function AIExplorerActivity() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // Every experiment comes from the database; the tool is given just this one and opens it itself.
  const gen = useGenerated(moduleId ?? "");
  const activity = gen.entry?.activity as { kind?: string; type?: "C" | "R" } | null | undefined;
  const module = gen.entry
    ? { id: gen.entry.topic.code, title: gen.entry.topic.title, type: activity?.type ?? (activity?.kind === "class" ? "C" : "R") as "C" | "R" }
    : AI_EXPLORER_MODULES.find((m) => m.id === moduleId);
  const [guide, setGuide] = useState<AIModuleGuide | null>(null);
  const [game, setGame] = useState<ExplorerState | null>(null);
  // The loader clears when the experiment reports in, or shortly after its frame loads.
  const [frameReady, setFrameReady] = useState(false);
  const stage = stageOf(game);
  const title = module?.title ?? "Experiment";

  // Rio's teacher script for this experiment, stored with it in the database.
  useEffect(() => {
    setGuide(gen.entry?.guide ?? null);
    setGame(null);
  }, [moduleId, gen.entry]);

  useCanvasNarration({ frame: iframeRef, guide, game, title });

  // Progress for the roadmap's status lights: started once a trial is run,
  // completed once the student has predicted and seen the real answer.
  useEffect(() => {
    if (!moduleId || !game || game.home || user?.role !== "student") return;
    const g = game as ExplorerState & { predicted?: boolean; actual?: unknown };
    if (g.phase === "reveal" || g.phase === "complete" || (g.predicted && g.actual != null)) markExperiment(sid, moduleId, "completed");
    else if ((g.tries ?? 0) > 0 || (g.phase && g.phase !== "intro")) markExperiment(sid, moduleId, "in_progress");
  }, [game, moduleId, sid, user?.role]);

  // Back (the header's or the tool's own "home"/back, which posts ai-explorer:exit) returns to the
  // roadmap's AI Explorer card, opened at the page with this experiment — Recipe's roadmap is the real hub.
  const backToExplorer = useCallback(
    () => navigate("/student/roadmap", { state: { aiExplorer: moduleId } }),
    [navigate, moduleId],
  );
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "ai-explorer:exit") backToExplorer();
      // Where the student is in the experiment, so Rio can teach along.
      if (e.data?.type === "ai-explorer:state") setGame(e.data as ExplorerState);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [backToExplorer]);

  if (gen.loading || gen.error) return <LessonLoading error={gen.error} />;
  const live = !!guide && !!game && !game.home;

  return (
    <div className="relative h-screen h-[100dvh] overflow-hidden flex flex-col">
      <PastelBlobBackdrop />
      <LessonHeader eyebrow={gen.entry?.topic.module.title ?? "AI Explorer"} title={title} onBack={backToExplorer}>
        {/* Collect data → Classify or regress → Plot → Fit → Predict */}
        {live && (
          <div className="hidden md:block">
            <LessonSteps current={stage} steps={stagesFor(moduleId).map((label, i) => ({ id: label, label, done: i < stage }))} />
          </div>
        )}
        {/* Classification or regression — shown once Rio has taught it, not before */}
        {module && stage >= 1 && (
          <span className="shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold"
            style={{ color: AI_TYPE[module.type].ink, background: AI_TYPE[module.type].bg }}>
            {AI_TYPE[module.type].name}
          </span>
        )}
      </LessonHeader>

      <div className="relative z-10 w-full flex-1 min-h-0">
        <iframe
          ref={iframeRef}
          title={title}
          src={`/tools/ai-explorer/index.html?embed=1&topic=${encodeURIComponent(moduleId ?? "")}`}
          allow="autoplay"
          className="w-full h-full border-0"
          style={{ background: "transparent", colorScheme: "normal" }}
          onLoad={() => window.setTimeout(() => setFrameReady(true), 1500)}
        />
        {/* The Rai loader until the experiment reports where it is */}
        {!game && !frameReady && <div className="absolute inset-0 flex items-center justify-center"><RaiLoader label="Setting up your experiment…" /></div>}
      </div>
    </div>
  );
}
