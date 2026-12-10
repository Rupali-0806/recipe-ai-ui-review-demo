// A module's "Start here" lesson: before the first topic, the agent (Rio)
// explains what the module is about in words, works an example on her own on
// the board while the student watches, shows how the lessons work, and ends
// with a short warm-up quiz. It plays by itself (the student can pause, go back
// a scene or mute). AI Explorer's guide teaches classification and regression
// as two parts. The content comes from the database: hand-written for the
// built-in modules, written by the Claude API for every module the super admin adds.
//
// Layout: header (back, title, the parts) · the board, as big as the screen
// allows · the narration dock.
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronLeft, Clock, Play, RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { resolveStudentId } from "@/api/client";
import { moduleGuide, type ModuleGuideOut } from "@/api/portal";
import { RAI } from "@/components/rai/ui";
import { PageBackdrop } from "@/components/ui/PageBackdrop";
import { RaiLoader } from "@/components/ui/RaiLoader";
import { useAuth } from "@/context/AuthContext";
import { AGENT, AgentAvatar } from "@/features/agent/agent";
import { BoardBig, BoardCanvas, BoardVisualView, Pic } from "@/features/board/Board";
import { BoardIcon } from "@/features/board/icons";
import { NarrationDock } from "@/features/board/NarrationDock";
import type { QuizItem } from "@/features/board/types";
import { boardAt, useNarration } from "@/features/board/useNarration";
import { AskRio } from "@/features/doubts/AskRio";
import { markGuideDone } from "@/features/guide/progress";

type Phase = "cover" | "watch" | "quiz" | "done";

const glass = {
  background: "rgba(255,255,255,0.8)", borderColor: "rgba(255,255,255,0.95)",
  backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)",
  boxShadow: "0 18px 40px -26px rgba(40,34,110,0.45), 0 1px 0 #fff inset",
} as const;
const GRAD = "rgb(var(--brand))";

export function ModuleGuidePage() {
  const { moduleKey = "" } = useParams<{ moduleKey: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const [data, setData] = useState<ModuleGuideOut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("cover");
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);

  useEffect(() => {
    setData(null); setError(null); setPhase("cover"); setAt(0);
    moduleGuide(moduleKey).then(setData).catch((e) => setError(e instanceof Error ? e.message : "This guide could not be loaded."));
  }, [moduleKey]);

  // Every scene of every part, in order.
  const scenes = useMemo(() => (data?.guide.parts ?? []).flatMap((p, pi) =>
    p.scenes.map((s, si) => ({ ...s, part: p, partIndex: pi, indexInPart: si }))), [data]);
  const scene = scenes[Math.min(at, Math.max(0, scenes.length - 1))];

  const advance = useRef<number | null>(null);
  const onDone = useCallback(() => {
    advance.current = window.setTimeout(() => {
      advance.current = null;
      if (at < scenes.length - 1) setAt(at + 1);
      else setPhase(data?.guide.quiz.length ? "quiz" : "done");
    }, 1200);
  }, [at, scenes.length, data]);
  useEffect(() => () => { if (advance.current) clearTimeout(advance.current); }, [at, phase]);

  const n = useNarration(scene?.beats ?? [], `${moduleKey}:${at}`, { autoplay: phase === "watch", onDone });
  const board = scene ? boardAt(scene.beats, n.index, scene.visual) : { step: 0, hl: null };
  const beat = scene?.beats[Math.min(n.index, scene.beats.length - 1)];
  // How far through this scene the narration is (for the timeline).
  const sceneProgress = scene ? Math.min(1, (n.index + (n.done ? 1 : n.progress)) / scene.beats.length) : 0;

  // Space pauses and plays while watching (not while typing, e.g. in Ask Rio).
  const live = useRef({ n, phase });
  live.current = { n, phase };
  useEffect(() => {
    const ours = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return false;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
      return live.current.phase === "watch";
    };
    // A focused button is pressed when Space is released: stop that too, so it doesn't toggle twice.
    const onUp = (e: KeyboardEvent) => { if (ours(e)) e.preventDefault(); };
    const onKey = (e: KeyboardEvent) => {
      if (!ours(e)) return;
      e.preventDefault(); // no button press, no page scroll
      if (e.repeat) return;
      const nar = live.current.n;
      if (nar.playing) nar.pause();
      else if (advance.current) { clearTimeout(advance.current); advance.current = null; } // the scene just ended: stay on it
      else nar.play();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onUp); };
  }, []);

  const go = (i: number) => { if (advance.current) clearTimeout(advance.current); advance.current = null; setAt(Math.max(0, Math.min(scenes.length - 1, i))); };
  const start = () => { setPhase("watch"); setAt(0); n.play(); };
  const toPart = (i: number) => { setPhase("watch"); go(scenes.findIndex((s) => s.partIndex === i)); n.play(); };

  if (error) return (
    <div className="relative min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center k-paper">
      <PageBackdrop />
      <p className="relative z-10 font-semibold" style={{ color: RAI.ink }}>{error}</p>
      <button type="button" onClick={() => navigate("/student/home")} className="relative z-10 text-sm font-bold underline" style={{ color: RAI.violet }}>Back to home</button>
    </div>
  );
  if (!data) return (
    <div className="relative min-h-screen"><PageBackdrop /><div className="relative z-10"><RaiLoader screen label="Getting your guide ready…" /></div></div>
  );

  const g = data.guide;
  const screenText = () => [
    `Module guide: ${g.title}.`,
    phase === "watch" && scene ? `Part: ${scene.part.title}${scene.title ? `, scene "${scene.title}"` : ""}. ${AGENT.name} is saying: "${beat?.say ?? ""}"` : "",
    phase === "watch" && scene ? `On the board: ${JSON.stringify(scene.visual)}` : "",
  ].filter(Boolean).join("\n");

  // Per part: how much of it has been watched (0–1), for the header stepper.
  const partFill = g.parts.map((_, pi) => {
    if (phase === "quiz" || phase === "done") return 1;
    if (phase === "cover") return 0;
    const own = scenes.filter((s) => s.partIndex === pi);
    const first = scenes.findIndex((s) => s.partIndex === pi);
    if (at < first) return 0;
    if (at >= first + own.length) return 1;
    return (at - first + sceneProgress) / own.length;
  });

  return (
    <div className="relative h-screen h-[100dvh] overflow-hidden flex flex-col k-paper">
      <PageBackdrop />

      {/* ── Header: back, the guide, the parts ── */}
      <header className="relative z-10 mx-auto w-full max-w-[1240px] flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4 pb-3">
        <button onClick={() => navigate("/student/home")} aria-label="Back to home"
          className="w-10 h-10 shrink-0 rounded-full border flex items-center justify-center transition-transform hover:-translate-x-0.5" style={{ ...glass, color: RAI.ink }}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-[200px]">
          <p className="text-cap font-black uppercase tracking-[0.18em] truncate" style={{ color: RAI.violet }}>{data.title} · Start here</p>
          <h1 className="font-display text-lg sm:text-h5 font-extrabold truncate leading-tight" style={{ color: RAI.ink }}>{g.title}</h1>
        </div>
        <nav aria-label="Guide parts" className="flex items-center gap-1 rounded-full border p-1.5 shrink-0 overflow-x-auto max-w-full" style={glass}>
          {g.parts.map((p, i) => {
            const current = phase === "watch" && scene?.partIndex === i;
            const finished = partFill[i] >= 1;
            return (
              <button key={i} type="button" disabled={phase === "cover"} onClick={() => toPart(i)}
                className="relative overflow-hidden inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all disabled:cursor-default"
                style={current ? { background: GRAD, color: "rgb(var(--brand-on))", boxShadow: "0 8px 18px -10px rgb(var(--brand-lip) / 0.9)" } : { color: finished ? RAI.mintInk : RAI.ink, background: finished ? "rgba(220,252,231,0.7)" : "transparent" }}>
                {finished && !current ? <Check className="h-3.5 w-3.5" /> : <span className={current ? "opacity-80" : "opacity-50"}>{i + 1}</span>}
                <span className={current ? "" : "hidden lg:inline"}>{p.title}</span>
                {current && <span className="absolute left-2 right-2 bottom-0.5 h-[3px] rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.3)" }}>
                  <span className="block h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${partFill[i] * 100}%` }} />
                </span>}
              </button>
            );
          })}
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap"
            style={phase === "quiz" ? { background: GRAD, color: "rgb(var(--brand-on))" } : { color: phase === "done" ? RAI.mintInk : RAI.ink }}>
            {phase === "done" ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}<span className={phase === "quiz" ? "" : "hidden lg:inline"}>Warm-up quiz</span>
          </span>
        </nav>
      </header>

      <main className="relative z-10 w-full flex-1 min-h-0 px-3 sm:px-4 pb-3 flex flex-col gap-2.5">
       <BoardBig>
        {phase === "cover" && <Cover data={data} onStart={start} />}

        {phase === "watch" && scene && (
          <>
            <BoardCanvas sceneKey={at} tone={scene.partIndex} scenery className="flex-1 min-h-[300px]"
              header={
                <div className="flex items-center gap-3 px-5 sm:px-7 pt-4 sm:pt-5">
                  <span className="shrink-0 rounded-full px-3 py-1 text-cap font-black uppercase tracking-[0.14em] text-[rgb(var(--brand-on))]" style={{ background: GRAD }}>
                    {scene.part.kicker ?? `Part ${scene.partIndex + 1}`}
                  </span>
                  <AnimatePresence mode="wait">
                    <motion.p key={at} className="flex-1 min-w-0 truncate font-display text-base sm:text-lg font-extrabold" style={{ color: RAI.ink }}
                      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                      {scene.title ?? scene.part.title}
                    </motion.p>
                  </AnimatePresence>
                  <span className="shrink-0 text-xs font-black tabular-nums rounded-full px-2.5 py-1" style={{ background: "rgba(125,111,234,0.1)", color: RAI.violet }}>
                    {at + 1} / {scenes.length}
                  </span>
                </div>
              }>
              <BoardVisualView visual={scene.visual} step={board.step} hl={board.hl} />
            </BoardCanvas>

            <NarrationDock n={n} text={beat?.say ?? ""}
              onPrev={() => go(at - 1)} prevDisabled={at === 0}
              onNext={() => (at < scenes.length - 1 ? go(at + 1) : setPhase(g.quiz.length ? "quiz" : "done"))}
              footer={
                <div className="flex gap-1" aria-hidden="true">
                  {scenes.map((s, i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full overflow-hidden ${i > 0 && s.partIndex !== scenes[i - 1].partIndex ? "ml-1.5" : ""}`}
                      style={{ background: "rgba(31,36,64,0.09)" }}>
                      <span className="block h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${i < at ? 100 : i === at ? sceneProgress * 100 : 0}%`, background: "rgb(var(--brand))" }} />
                    </span>
                  ))}
                </div>
              } />
          </>
        )}

        {phase === "quiz" && (
          <GuideQuiz items={g.quiz} onFinish={(s) => { setScore(s); markGuideDone(sid, moduleKey, s, g.quiz.length); setPhase("done"); }} />
        )}

        {phase === "done" && (
          <Finished title={data.title} score={score} total={g.quiz.length}
            onReplay={() => { setPhase("watch"); go(0); n.play(); }} onGo={() => navigate("/student/home")} />
        )}
       </BoardBig>
      </main>

      <AskRio raised={phase === "watch" ? "always" : false} lesson={`${data.title} — Start here: ${g.title}`} moduleKey={moduleKey} screen={screenText}
        onOpen={() => { if (n.playing) n.pause(); }} />
    </div>
  );
}

function Cover({ data, onStart }: { data: ModuleGuideOut; onStart: () => void }) {
  const g = data.guide;
  const beats = g.parts.reduce((s, p) => s + p.scenes.reduce((t, sc) => t + sc.beats.length, 0), 0);
  const minutes = Math.max(2, Math.round((beats * 7) / 60));
  const title = g.parts[0]?.scenes.find((s) => s.visual.kind === "title")?.visual as { emoji?: string; icon?: string } | undefined;
  const hero = title?.icon || title?.emoji ? title : { icon: data.style === "ai_explorer" ? "robot" : "idea" };
  return (
    <BoardCanvas sceneKey="cover" className="flex-1 min-h-[440px]">
      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] items-center max-w-6xl mx-auto px-1 sm:px-4">
        <div className="flex flex-col gap-5 order-2 lg:order-1">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: RAI.violet }}>Start here · {data.title}</p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.05]"
              style={{ background: "linear-gradient(120deg,#1F2440 10%,rgb(var(--brand-ink)) 65%,rgb(var(--brand)) 95%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
              {g.title}
            </h2>
            <p className="mt-3 max-w-xl text-base sm:text-lg font-semibold" style={{ color: RAI.inkSoft }}>{g.summary}</p>
          </div>
          <ol className="relative flex flex-col gap-2.5 pl-1">
            <span aria-hidden="true" className="absolute left-[15px] top-3 bottom-3 w-0.5 rounded-full" style={{ background: "rgba(125,111,234,0.2)" }} />
            {g.parts.map((p, i) => (
              <motion.li key={i} className="relative flex items-center gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
                <span className="relative z-10 w-7 h-7 rounded-full text-xs font-black text-[rgb(var(--brand-on))] flex items-center justify-center shrink-0" style={{ background: GRAD }}>{i + 1}</span>
                <span className="font-bold" style={{ color: RAI.ink }}>{p.title}</span>
                <span className="text-xs font-semibold" style={{ color: RAI.inkFaint }}>{p.scenes.length} {p.scenes.length === 1 ? "scene" : "scenes"}</span>
              </motion.li>
            ))}
            <motion.li className="relative flex items-center gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + g.parts.length * 0.08 }}>
              <span className="relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: "#fff4d6", color: "#a16207" }}><Sparkles className="w-3.5 h-3.5" /></span>
              <span className="font-bold" style={{ color: RAI.ink }}>Warm-up quiz</span>
              <span className="text-xs font-semibold" style={{ color: RAI.inkFaint }}>{g.quiz.length} questions</span>
            </motion.li>
          </ol>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={onStart}
              className="inline-flex items-center gap-2.5 rounded-full pl-2 pr-7 py-2 text-base font-extrabold text-white transition-transform hover:-translate-y-0.5 active:translate-y-0"
              style={{ background: GRAD, boxShadow: "0 1px 0 rgba(255,255,255,0.35) inset, 0 18px 32px -14px rgb(var(--brand-lip) / 0.9)" }}>
              <span className="w-10 h-10 rounded-full bg-white/25 flex items-center justify-center"><Play className="w-5 h-5 translate-x-[1px]" /></span>
              Watch with {AGENT.name}
            </button>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: RAI.inkFaint }}><Clock className="w-4 h-4" /> About {minutes} minutes</span>
          </div>
        </div>
        <div className="order-1 lg:order-2 flex flex-col items-center gap-4">
          <div className="relative">
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ width: 280, height: 280, background: "radial-gradient(closest-side, rgba(167,156,245,0.45), rgba(167,156,245,0))" }} />
            <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}>
              <Pic p={hero} size={190} />
            </motion.div>
          </div>
          <motion.div className="relative flex items-center gap-3 rounded-[22px] border px-4 py-3 max-w-xs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            style={{ background: "#fff", borderColor: "rgba(125,111,234,0.2)", boxShadow: "0 16px 30px -20px rgba(52,44,140,0.6)" }}>
            <AgentAvatar size={44} />
            <p className="text-sm font-semibold leading-snug" style={{ color: RAI.ink }}>
              Hi, I'm <b>{AGENT.name}</b>! I'll explain everything, then you try a quick quiz.
            </p>
          </motion.div>
        </div>
      </div>
    </BoardCanvas>
  );
}

// Options in a fixed shuffled order per question, so the right answer isn't always first.
function shuffled(item: QuizItem): string[] {
  const opts = [item.a, ...item.d];
  let h = 0;
  for (const ch of item.q) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return opts.map((o, i) => ({ o, k: (h >> (i * 3)) % 97 + i * 0.01 })).sort((x, y) => x.k - y.k).map((x) => x.o);
}

function GuideQuiz({ items, onFinish }: { items: QuizItem[]; onFinish: (score: number) => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<(string | null)[]>(() => items.map(() => null));
  const q = items[i];
  const opts = useMemo(() => shuffled(q), [q]);
  const choice = picked[i];
  const score = picked.filter((p, k) => p === items[k].a).length;
  const styles = {
    idle: { background: "linear-gradient(180deg, #ffffff 0%, #f7f6ff 100%)", borderColor: "rgba(110,100,210,0.18)", color: RAI.ink,
      boxShadow: "0 1px 0 #fff inset, 0 4px 0 rgba(110,100,210,0.12), 0 14px 24px -18px rgba(52,44,140,0.5)" },
    right: { background: "linear-gradient(180deg, #ecfdf3 0%, #d1fae1 100%)", borderColor: "#4ade80", color: "#14532d",
      boxShadow: "0 0 0 4px rgba(74,222,128,0.18), 0 16px 28px -16px rgba(22,163,74,0.6)" },
    wrong: { background: "linear-gradient(180deg, #fff5f5 0%, #fee2e2 100%)", borderColor: "#f87171", color: "#7f1d1d" },
    faded: { background: "rgba(255,255,255,0.6)", borderColor: "rgba(31,36,64,0.06)", color: RAI.inkFaint },
  };
  return (
    <BoardCanvas sceneKey={`q${i}`} className="flex-1 min-h-[440px]">
      <div className="w-full max-w-4xl mx-auto flex flex-col gap-4">
        <div className="flex gap-1.5">
          {items.map((it, k) => (
            <span key={k} className="h-2.5 flex-1 rounded-full transition-all"
              style={{ background: picked[k] == null ? (k === i ? "rgb(var(--brand))" : "rgba(31,36,64,0.09)")
                : picked[k] === it.a ? "linear-gradient(90deg,#6ee7a8,#22c55e)" : "linear-gradient(90deg,#fca5a5,#ef4444)",
                boxShadow: "inset 0 1px 2px rgba(31,36,64,0.08)" }} />
          ))}
        </div>
        <p className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: RAI.violet }}>Warm-up quiz · Question {i + 1} of {items.length}</p>
        <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-snug" style={{ color: RAI.ink }}>{q.q}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {opts.map((o, k) => {
            const st = choice == null ? styles.idle : o === q.a ? styles.right : o === choice ? styles.wrong : styles.faded;
            return (
              <button key={o} type="button" disabled={choice != null}
                onClick={() => setPicked((p) => p.map((v, x) => (x === i ? o : v)))}
                className="rounded-2xl border-2 px-4 py-4 sm:py-5 text-left text-base sm:text-lg font-bold transition-all enabled:hover:-translate-y-0.5 enabled:active:translate-y-[2px] flex items-center gap-3"
                style={st}>
                <span className="w-7 h-7 rounded-lg shrink-0 text-xs font-black flex items-center justify-center" style={{ background: "rgba(125,111,234,0.12)", color: RAI.violet }}>{"ABCD"[k]}</span>
                {o}
              </button>
            );
          })}
        </div>
        <AnimatePresence>
          {choice != null && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl px-4 py-3 flex items-start gap-3"
              style={{ background: choice === q.a ? RAI.mint : RAI.blush }}>
              <AgentAvatar size={34} />
              <div>
                <p className="font-extrabold" style={{ color: choice === q.a ? RAI.mintInk : RAI.blushInk }}>{choice === q.a ? "Yes, that's it!" : `Not quite — it's "${q.a}".`}</p>
                <p className="text-sm font-semibold" style={{ color: RAI.ink }}>{q.why}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex justify-end">
          <button type="button" disabled={choice == null}
            onClick={() => (i < items.length - 1 ? setI(i + 1) : onFinish(score))}
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white transition-all disabled:opacity-40"
            style={{ background: GRAD, boxShadow: "0 12px 24px -14px rgb(var(--brand-lip) / 0.9)" }}>
            {i < items.length - 1 ? "Next question" : "Finish"} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </BoardCanvas>
  );
}

function Finished({ title, score, total, onReplay, onGo }: { title: string; score: number; total: number; onReplay: () => void; onGo: () => void }) {
  return (
    <BoardCanvas sceneKey="done" className="flex-1 min-h-[440px]">
      <div className="flex flex-col items-center text-center gap-4">
        <motion.div initial={{ scale: 0.5, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
          <BoardIcon name="trophy" size={140} />
        </motion.div>
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold" style={{ color: RAI.ink }}>You're ready for {title}!</h2>
        {total > 0 && <p className="text-lg font-bold" style={{ color: RAI.inkSoft }}>Warm-up quiz: {score} of {total} right</p>}
        <div className="flex flex-wrap justify-center gap-3 mt-2">
          <button type="button" onClick={onReplay} className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-extrabold"
            style={{ background: "#fff", borderColor: "rgba(110,100,210,0.25)", color: RAI.violet }}>
            <RotateCcw className="w-4 h-4" /> Watch again
          </button>
          <button type="button" onClick={onGo} className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white"
            style={{ background: GRAD, boxShadow: "0 14px 28px -14px rgb(var(--brand-lip) / 0.9)" }}>
            Start your first lesson <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </BoardCanvas>
  );
}
