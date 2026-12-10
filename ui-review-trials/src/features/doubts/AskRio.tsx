// "Ask Rio" (the agent, features/agent): on every lesson page a student can
// ask a doubt about what they are looking at. What is on the screen right now
// (the lesson's current scene, question, data or working) goes to her with the
// question, and she answers on her board: she draws the explanation (a worked
// example, a picture, a graph…) and talks it through in the app's voice, with a
// short written answer in the chat beside it. See backend routers/doubts.py.
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircleQuestion, Send, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { askRai, type DoubtTurn } from "@/api/portal";
import { RAI } from "@/components/rai/ui";
import { AGENT } from "@/features/agent/agent";
import { RaiLoader } from "@/components/ui/RaiLoader";
import { RaiAvatar } from "@/features/ai-guide/RaiGuide";
import { BoardCanvas, BoardVisualView } from "@/features/board/Board";
import { BoardIcon } from "@/features/board/icons";
import type { BoardScene } from "@/features/board/types";
import { boardAt, useNarration } from "@/features/board/useNarration";
import { NarrationDock } from "@/features/board/NarrationDock";
import { useNewLook } from "@/theme/UiTheme";
import { JuniorAskButton, JuniorDoubtSheet } from "@/features/doubts/JuniorDoubt";

type Turn = { q: string; a?: string; scene?: BoardScene; error?: string };

const STARTERS = ["Explain this part again", "Why is that the answer?", "Show me another example"];
const EMPTY: BoardScene["beats"] = [];

export function AskRio({ lesson, screen, moduleKey, topicCode, onOpen, onClose, raised = false, inline = false }: {
  /** The lesson's name, as the student sees it. */
  lesson: string;
  /** What is on the screen right now, as text (read when the doubt is sent). */
  screen: () => string | Promise<string>;
  moduleKey?: string;
  topicCode?: string;
  /** The lesson should hold still (pause its narration) while Rai answers. */
  onOpen?: () => void;
  onClose?: () => void;
  /** Sit higher, clear of a bar along the bottom: on smaller screens (true) or always. */
  raised?: boolean | "always";
  /** A compact button where it is placed (e.g. in a page header) instead of floating. */
  inline?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const scene = shown != null ? turns[shown]?.scene : undefined;
  const n = useNarration(scene?.beats ?? EMPTY, `${shown}`, { autoplay: true });
  const board = scene ? boardAt(scene.beats, n.index, scene.visual) : { step: 0, hl: null };
  const beat = scene?.beats[Math.min(n.index, scene.beats.length - 1)];

  const show = () => { setOpen(true); onOpen?.(); window.setTimeout(() => inputRef.current?.focus(), 250); };
  const hide = useCallback(() => { n.pause(); setOpen(false); onClose?.(); }, [n, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hide]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [turns, busy]);

  const junior = useNewLook();

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText("");
    setBusy(true);
    n.pause();
    const at = turns.length;
    setTurns((t) => [...t, { q: question }]);
    setShown(null);
    let onScreen = "";
    try { onScreen = (await screen()).slice(0, 6000); } catch { /* answer without it */ }
    const history: DoubtTurn[] = turns.filter((t) => t.a).slice(-4).map((t) => ({ q: t.q, a: t.a! }));
    try {
      const r = await askRai({ question, screen: onScreen, lesson, module_key: moduleKey, topic_code: topicCode, history });
      setTurns((t) => t.map((x, i) => (i === at ? { ...x, a: r.text, scene: r.scene } : x)));
      setShown(at);
    } catch (e) {
      setTurns((t) => t.map((x, i) => (i === at ? { ...x, error: e instanceof Error ? e.message : `${AGENT.name} couldn't answer just now. Try again.` } : x)));
    } finally {
      setBusy(false);
    }
  };

  // The junior look draws the same conversation its own way (features/doubts/JuniorDoubt).
  if (junior) return (
    <>
      {inline
        ? <JuniorAskButton inline onClick={show} />
        : <AnimatePresence>{!open && <JuniorAskButton onClick={show} raised={raised} />}</AnimatePresence>}
      <JuniorDoubtSheet open={open} lesson={lesson} turns={turns} busy={busy} shown={shown} text={text} scene={scene}
        board={board} beatSay={beat?.say ?? ""} n={n} inputRef={inputRef} listRef={listRef}
        setText={setText} setShown={setShown} ask={ask} hide={hide} />
    </>
  );

  return (
    <>
      {inline && (
        <button type="button" onClick={show} aria-label={`Ask ${AGENT.name} a doubt about this lesson`}
          className="inline-flex shrink-0 items-center gap-2 rounded-full pl-1 pr-3.5 py-1 border text-xs font-extrabold transition-transform hover:-translate-y-0.5 active:translate-y-0"
          style={{ background: "rgba(255,255,255,0.92)", borderColor: "rgba(125,111,234,0.3)", color: RAI.violet, boxShadow: "0 10px 22px -14px rgba(52,44,140,0.6)" }}>
          <RaiAvatar size={28} /> Ask {AGENT.name}
        </button>
      )}

      {/* The button, bottom right of every lesson */}
      <AnimatePresence>
        {!open && !inline && (
          <motion.button type="button" onClick={show}
            initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.9 }}
            className={`fixed ${raised === "always" ? "bottom-[104px]" : raised ? "bottom-28 xl:bottom-6" : "bottom-4 sm:bottom-6"} right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 rounded-full pl-1.5 pr-4 py-1.5 border transition-transform hover:-translate-y-0.5 active:translate-y-0 ask-rio-fab`}
            style={{ background: "rgba(255,255,255,0.92)", borderColor: "rgba(125,111,234,0.3)", backdropFilter: "blur(14px)", boxShadow: "0 18px 38px -18px rgba(52,44,140,0.65)" }}
            aria-label={`Ask ${AGENT.name} a doubt about this lesson`}>
            <RaiAvatar size={40} />
            <span className="text-left leading-tight">
              <span className="ask-rio-q block text-cap font-bold" style={{ color: RAI.inkFaint }}>Have a doubt?</span>
              <span className="ask-rio-name block text-sm font-extrabold" style={{ color: RAI.violet }}>Ask {AGENT.name}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {createPortal(<AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex items-stretch justify-center p-2 sm:p-5"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ background: "rgba(31,36,64,0.28)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
            role="dialog" aria-modal="true" aria-label={`Ask ${AGENT.name}`}
            onMouseDown={(e) => { if (e.target === e.currentTarget) hide(); }}>
            <motion.div className="relative w-full max-w-[1240px] flex flex-col lg:flex-row gap-3 rounded-[32px] border p-3"
              initial={{ y: 30, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, scale: 0.98 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
              style={{ background: "rgba(244,243,255,0.9)", borderColor: "rgba(255,255,255,0.95)", boxShadow: "0 40px 90px -40px rgba(31,36,64,0.6)" }}>

              {/* Rai's board */}
              <div className="flex-1 min-h-0 flex flex-col gap-3 min-w-0 h-[52vh] lg:h-auto">
                <BoardCanvas sceneKey={busy ? "busy" : shown ?? "empty"} className="flex-1 min-h-0"
                  header={scene?.title && !busy ? (
                    <div className="flex items-center gap-3 px-5 pt-4">
                      <span className="rounded-full px-3 py-1 text-cap font-black uppercase tracking-[0.14em] text-[rgb(var(--brand-on))]" style={{ background: "rgb(var(--brand))" }}>Your question</span>
                      <p className="font-display text-base sm:text-lg font-extrabold truncate" style={{ color: RAI.ink }}>{scene.title}</p>
                    </div>
                  ) : undefined}>
                  {busy ? (
                    <RaiLoader label={`${AGENT.name} is thinking and drawing…`} size="md" />
                  ) : scene ? (
                    <BoardVisualView visual={scene.visual} step={board.step} hl={board.hl} />
                  ) : (
                    <div className="flex flex-col items-center text-center gap-3 px-4">
                      <BoardIcon name="idea" size={84} />
                      <p className="font-display text-2xl font-extrabold" style={{ color: RAI.ink }}>Ask me anything about this lesson</p>
                      <p className="max-w-md font-semibold" style={{ color: RAI.inkSoft }}>I can see what's on your screen. I'll draw the answer out here and talk you through it.</p>
                    </div>
                  )}
                </BoardCanvas>
                {scene && !busy && <NarrationDock n={n} text={beat?.say ?? ""} />}
              </div>

              {/* The conversation */}
              <div className="w-full lg:w-[360px] shrink-0 flex flex-col min-h-0 rounded-3xl border h-[38vh] lg:h-auto"
                style={{ background: "rgba(255,255,255,0.85)", borderColor: "rgba(255,255,255,0.95)" }}>
                <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-2.5 border-b" style={{ borderColor: RAI.line }}>
                  <RaiAvatar size={34} />
                  <div className="flex-1 min-w-0">
                    <p className="font-extrabold text-sm leading-tight" style={{ color: RAI.ink }}>Ask {AGENT.name}</p>
                    <p className="text-xs truncate" style={{ color: RAI.inkFaint }}>{lesson}</p>
                  </div>
                  <button type="button" onClick={hide} aria-label="Close" className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[rgba(125,111,234,0.12)]" style={{ color: RAI.ink }}>
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-3">
                  {turns.length === 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold px-1" style={{ color: RAI.inkSoft }}>Stuck on something? Type your doubt, or try:</p>
                      {STARTERS.map((s) => (
                        <button key={s} type="button" onClick={() => ask(s)}
                          className="w-full text-left rounded-2xl border px-3.5 py-2.5 text-sm font-bold transition-all hover:-translate-y-0.5"
                          style={{ background: "linear-gradient(180deg,#fff,#f7f6ff)", borderColor: "rgba(110,100,210,0.2)", color: RAI.violet }}>
                          <MessageCircleQuestion className="inline w-4 h-4 mr-1.5 -mt-0.5" />{s}
                        </button>
                      ))}
                    </div>
                  )}
                  {turns.map((t, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-end">
                        <p className="max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-sm font-semibold text-white" style={{ background: RAI.gradient }}>{t.q}</p>
                      </div>
                      {(t.a || t.error) && (
                        <button type="button" disabled={!t.scene} onClick={() => setShown(i)}
                          className="flex items-start gap-2 text-left w-full group">
                          <RaiAvatar size={26} />
                          <span className="max-w-[85%] rounded-2xl rounded-bl-md border px-3.5 py-2 text-sm font-semibold transition-all"
                            style={{ background: t.error ? RAI.blush : shown === i ? "#eeedff" : "#fff", borderColor: shown === i ? "rgba(125,111,234,0.45)" : RAI.line, color: t.error ? RAI.blushInk : RAI.ink }}>
                            {t.error ?? t.a}
                            {t.scene && shown !== i && <span className="block mt-1 text-xs font-bold" style={{ color: RAI.violet }}>Show on the board</span>}
                          </span>
                        </button>
                      )}
                    </div>
                  ))}
                  {busy && (
                    <div className="flex items-center gap-2"><RaiAvatar size={26} speaking />
                      <span className="rounded-2xl rounded-bl-md border px-3.5 py-2.5 inline-flex gap-1" style={{ background: "#fff", borderColor: RAI.line }}>
                        {[0, 1, 2].map((k) => <motion.span key={k} className="w-1.5 h-1.5 rounded-full" style={{ background: RAI.violet }}
                          animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: k * 0.18 }} />)}
                      </span>
                    </div>
                  )}
                </div>

                <form className="p-3 border-t flex items-end gap-2" style={{ borderColor: RAI.line }}
                  onSubmit={(e) => { e.preventDefault(); ask(text); }}>
                  <textarea ref={inputRef} value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} rows={2}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }}
                    placeholder="Type your doubt…" aria-label="Your doubt"
                    className="flex-1 resize-none rounded-2xl border px-3.5 py-2.5 text-sm font-semibold outline-none focus:ring-4 focus:ring-[#7d6fea]/20"
                    style={{ background: "#fff", borderColor: "rgba(110,100,210,0.25)", color: RAI.ink }} />
                  <button type="submit" disabled={!text.trim() || busy} aria-label="Ask"
                    className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-white transition-all disabled:opacity-40"
                    style={{ background: RAI.gradientViolet, boxShadow: "0 10px 20px -10px rgba(91,110,232,0.9)" }}>
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
}

/** The visible text of a same-origin frame (a lesson player or the AI Explorer), tidied. */
export function frameText(frame: HTMLIFrameElement | null, selector = "body"): string {
  try {
    const el = frame?.contentDocument?.querySelector(selector) as HTMLElement | null;
    return (el?.innerText ?? "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  } catch {
    return "";
  }
}

/** The visible text of part of this page. */
export function pageText(el: Element | null): string {
  return ((el as HTMLElement | null)?.innerText ?? "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
