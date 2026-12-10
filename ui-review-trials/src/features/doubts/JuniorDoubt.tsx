// "Ask Rio" in the junior look: the button that opens it and the doubt screen
// itself. AskRio owns all the behaviour (reading the screen, asking the
// server, the conversation, narrating the board); this file only draws it.
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, HelpCircle, Lightbulb, Presentation, Shapes, X } from "lucide-react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { AGENT, AgentAvatar } from "@/features/agent/agent";
import { BoardCanvas, BoardVisualView } from "@/features/board/Board";
import type { BoardScene } from "@/features/board/types";
import type { Narration } from "@/features/board/useNarration";
import { NarrationDock } from "@/features/board/NarrationDock";
import { Lightbulb as LightbulbDuo, MagnifyingGlass } from "@phosphor-icons/react";
import { Rio } from "@/ui/junior/Rio";
import { useMiddle, useSenior, useUiTheme } from "@/theme/UiTheme";

export type DoubtTurn = { q: string; a?: string; scene?: BoardScene; error?: string };

const STARTERS: { text: string; icon: typeof HelpCircle; tone: string }[] = [
  { text: "Explain this part again", icon: Lightbulb, tone: "sun" },
  { text: "Why is that the answer?", icon: HelpCircle, tone: "sky" },
  { text: "Show me another example", icon: Shapes, tone: "mint" },
];

/** The launcher: a chunky button in a page header (inline), or floating bottom-right. */
export function JuniorAskButton({ inline, onClick, raised }: { inline?: boolean; onClick: () => void; raised?: boolean | "always" }) {
  const label = `Ask ${AGENT.name} a doubt about this lesson`;
  if (inline) return (
    <button type="button" onClick={onClick} aria-label={label} className="k-btn k-btn-sm !h-11 !rounded-full !pl-1.5 !pr-1.5 sm:!pr-4 shrink-0">
      <span className="rounded-full bg-white/20 p-0.5"><AgentAvatar size={30} /></span><span className="hidden sm:inline">Ask {AGENT.name}</span>
    </button>
  );
  return (
    <motion.button type="button" onClick={onClick} aria-label={label}
      initial={{ opacity: 0, y: 18, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.9 }}
      className={`k-btn fixed right-4 sm:right-6 z-40 !h-[60px] !rounded-full !pl-2 !pr-5 ${raised === "always" ? "bottom-[104px]" : raised ? "bottom-28 xl:bottom-6" : "bottom-5 sm:bottom-6"}`}>
      <span className="relative rounded-full bg-white/20 p-0.5">
        <AgentAvatar size={42} />
        <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-k-sun ring-2 ring-[rgb(var(--k-primary))]" aria-hidden="true" />
      </span>
      <span className="text-left leading-tight">
        <span className="block text-cap font-bold text-white/80">Have a doubt?</span>
        <span className="block text-lead">Ask {AGENT.name}</span>
      </span>
    </motion.button>
  );
}

export function JuniorDoubtSheet(p: {
  open: boolean; lesson: string; turns: DoubtTurn[]; busy: boolean; shown: number | null; text: string;
  scene?: BoardScene; board: { step: number; hl: unknown }; beatSay: string; n: Narration;
  inputRef: RefObject<HTMLTextAreaElement>; listRef: RefObject<HTMLDivElement>;
  setText: (t: string) => void; setShown: (i: number) => void; ask: (q: string) => void; hide: () => void;
}) {
  const mood = p.busy ? "think" : p.n.speaking ? "talk" : p.scene ? "idle" : "wave";
  const empty = !p.busy && !p.scene;
  const senior = useSenior();
  const middle = useMiddle();
  const kind = useUiTheme().kind;
  // Junior gets a light header in their own style; senior a crisp one; middle its flat block.
  const light = senior || kind === "junior";
  const lightBg = kind === "junior" ? "linear-gradient(110deg, rgb(var(--k-primary-soft)) 0%, rgb(var(--k-surface)) 70%)" : undefined;

  return createPortal(
    <AnimatePresence>
      {p.open && (
        <motion.div className="fixed inset-0 z-50 flex items-stretch justify-center p-2 sm:p-4 font-kidbody text-k-ink"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ background: senior ? "rgb(9 11 20 / 0.5)" : middle ? "rgb(24 20 38 / 0.5)" : "rgb(27 25 72 / 0.4)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
          role="dialog" aria-modal="true" aria-label={`Ask ${AGENT.name}`}
          onMouseDown={(e) => { if (e.target === e.currentTarget) p.hide(); }}>
          <motion.div className="relative flex w-full max-w-[1320px] flex-col overflow-hidden rounded-[34px] border-2 border-k-border bg-k-bg-mid"
            style={{ boxShadow: "var(--k-pop-shadow)" }}
            initial={{ y: 40, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.97 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>

            {/* Header: Rio, who she is helping with, close */}
            {light ? (
              <header className="relative flex items-center gap-3 border-b border-k-border bg-k-surface px-4 py-2 sm:px-5" style={lightBg ? { background: lightBg } : undefined}>
                <div className="relative -my-3 -ml-1 shrink-0"><Rio mood={mood} size={senior ? 64 : 76} /></div>
                <div className="relative min-w-0 flex-1">
                  <p className={`font-kid font-semibold leading-tight text-k-ink ${senior ? "text-lg" : "text-h6"}`}>Ask {AGENT.name}</p>
                  <p className={`flex items-center gap-1.5 truncate text-k-ink-soft ${senior ? "text-meta" : "text-ui font-medium"}`}>
                    {(p.busy || p.n.speaking) && <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-k-primary" aria-hidden="true" />}
                    {p.busy ? `${AGENT.name} is thinking and drawing…` : p.n.speaking ? `${AGENT.name} is explaining…` : p.lesson}
                  </p>
                </div>
                <button type="button" onClick={p.hide} aria-label="Close" className="k-icon-btn"><X className="h-[18px] w-[18px]" /></button>
              </header>
            ) : (
            <header className={`relative flex items-center gap-3 overflow-hidden px-4 py-2.5 sm:px-6 text-white ${middle ? "border-b-[2.5px] border-[rgb(var(--m-line))]" : ""}`}
              style={{ background: middle ? "#6a4cff" : "linear-gradient(110deg, rgb(var(--k-primary)) 0%, #7b5cff 55%, rgb(var(--k-sky)) 100%)" }}>
              {middle ? <span aria-hidden="true" className="m-graph-light absolute inset-0" /> : <span aria-hidden="true" className="absolute -left-10 -top-16 h-40 w-40 rounded-full bg-white/10" />}
              <div className="relative -my-4 -ml-2 shrink-0"><Rio mood={mood} size={92} /></div>
              <div className="relative min-w-0 flex-1">
                <p className="font-kid text-2xl font-bold leading-tight">Ask {AGENT.name}</p>
                <p className="truncate text-sm font-bold text-white/85">
                  {p.busy ? `${AGENT.name} is thinking and drawing…` : p.n.speaking ? `${AGENT.name} is explaining…` : p.lesson}
                </p>
              </div>
              {middle ? (
                <button type="button" onClick={p.hide} aria-label="Close" className="k-icon-btn relative !bg-white !text-[#181426]"><X className="h-5 w-5" strokeWidth={2.8} /></button>
              ) : (
                <button type="button" onClick={p.hide} aria-label="Close" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/20 hover:bg-white/30">
                  <X className="h-5 w-5" strokeWidth={2.8} />
                </button>
              )}
            </header>
            )}

            <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-4 lg:flex-row">
              {/* Rio's board */}
              <div className="flex h-[50vh] min-h-0 min-w-0 flex-1 flex-col gap-3 lg:h-auto">
                <div className="k-paper relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] border-2 border-k-border bg-white" style={{ boxShadow: "var(--k-card-shadow)" }}>
                  {empty ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center text-[#1d1b4c]">
                      <Rio mood="wave" size={senior ? 132 : 180} dark={false} />
                      <p className="font-kid text-h4 font-bold leading-tight">Ask me anything about this lesson</p>
                      <p className="max-w-md font-bold text-[#555487]">I can see what's on your screen. I'll draw the answer here and talk you through it.</p>
                      <div className="mt-4 grid w-full max-w-2xl gap-3 sm:grid-cols-3">
                        {STARTERS.map((s) => (
                          <button key={s.text} type="button" onClick={() => p.ask(s.text)}
                            className="k-tile flex items-center gap-3 rounded-[20px] border-2 border-[#e2e4fb] bg-[#f6f6ff] px-3.5 py-3 text-left font-kid font-semibold text-[#1d1b4c]"
                            style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 #e2e4fb" }}>
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]" style={{ background: `rgb(var(--k-${s.tone}))`, boxShadow: `0 calc(3px * var(--k-lip)) 0 rgb(var(--k-${s.tone}-lip))` }}>
                              <s.icon className="h-5 w-5" style={{ color: s.tone === "sun" ? "#5a3b00" : "#fff" }} strokeWidth={2.5} />
                            </span>
                            {s.text}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <BoardCanvas sceneKey={p.busy ? "busy" : p.shown ?? "empty"} className="min-h-0 flex-1"
                      header={p.scene?.title && !p.busy ? (
                        <div className="flex items-center gap-3 px-5 pt-4">
                          <span className="rounded-full bg-k-primary px-3 py-1 font-kid text-xs font-semibold text-k-on-primary" style={{ boxShadow: "0 calc(2px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }}>Your question</span>
                          <p className="truncate font-kid text-lg font-semibold text-[#1d1b4c]">{p.scene.title}</p>
                        </div>
                      ) : undefined}>
                      {p.busy ? (
                        <div className="flex flex-col items-center gap-3 text-center">
                          <LightbulbDuo weight="duotone" size={88} color="rgb(var(--k-sun-lip))" className="animate-pulse" />
                          <p className="font-kid text-xl font-semibold text-[#1d1b4c]">{AGENT.name} is thinking and drawing…</p>
                        </div>
                      ) : p.scene ? (
                        <BoardVisualView visual={p.scene.visual} step={p.board.step} hl={p.board.hl as never} />
                      ) : null}
                    </BoardCanvas>
                  )}
                </div>
                {p.scene && !p.busy && <NarrationDock n={p.n} text={p.beatSay} />}
              </div>

              {/* The conversation */}
              <div className="flex h-[38vh] min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-[28px] border-2 border-k-border bg-k-surface lg:h-auto lg:w-[380px]" style={{ boxShadow: "var(--k-card-shadow)" }}>
                <div className="flex items-center gap-2 border-b-2 border-k-border px-4 py-3">
                  <Presentation className="h-5 w-5 text-k-primary-ink" />
                  <p className="font-kid text-lg font-semibold">Your questions</p>
                  <span className="ml-auto rounded-full bg-k-primary-soft px-2.5 py-0.5 text-xs font-extrabold text-k-primary-ink">{p.turns.length}</span>
                </div>

                <div ref={p.listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
                  {p.turns.length === 0 && (
                    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                      <MagnifyingGlass weight="duotone" size={56} color="rgb(var(--k-primary))" />
                      <p className="font-bold text-k-ink-soft">Stuck on something? Type your doubt below, or tap one of the ideas on the board.</p>
                    </div>
                  )}
                  {p.turns.map((t, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-end">
                        <p className="max-w-[85%] rounded-[20px] rounded-br-md bg-k-primary px-4 py-2.5 font-bold text-k-on-primary" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }}>{t.q}</p>
                      </div>
                      {(t.a || t.error) && (
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 shrink-0"><AgentAvatar size={30} /></span>
                          <div className={`max-w-[85%] rounded-[20px] rounded-bl-md border-2 px-4 py-2.5 font-semibold ${t.error ? "border-k-coral/40 bg-k-coral-soft text-k-coral-ink" : p.shown === i ? "border-k-primary bg-k-primary-soft text-k-ink" : "border-k-border bg-k-surface-2 text-k-ink"}`}>
                            {t.error ?? t.a}
                            {t.scene && p.shown !== i && (
                              <button type="button" onClick={() => p.setShown(i)} className="k-btn k-btn-sm mt-2 !min-h-[32px] !text-meta">
                                <Presentation className="h-4 w-4" /> Show on the board
                              </button>
                            )}
                            {t.scene && p.shown === i && <span className="mt-1.5 block text-xs font-extrabold text-k-primary-ink">On the board now</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {p.busy && (
                    <div className="flex items-center gap-2">
                      <AgentAvatar size={30} speaking />
                      <span className="inline-flex gap-1.5 rounded-[20px] rounded-bl-md border-2 border-k-border bg-k-surface-2 px-4 py-3">
                        {[0, 1, 2].map((k) => (
                          <motion.span key={k} className="h-2 w-2 rounded-full bg-k-primary" animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.15 }} />
                        ))}
                      </span>
                    </div>
                  )}
                </div>

                <form className="border-t-2 border-k-border p-3" onSubmit={(e) => { e.preventDefault(); p.ask(p.text); }}>
                  <div className="flex items-end gap-2 rounded-[22px] border-2 border-k-border bg-k-surface-2 p-1.5 pl-3 focus-within:border-k-primary">
                    <textarea ref={p.inputRef} value={p.text} onChange={(e) => p.setText(e.target.value.slice(0, 500))} rows={2}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); p.ask(p.text); } }}
                      placeholder="Type your doubt…" aria-label="Your doubt"
                      className="min-w-0 flex-1 resize-none bg-transparent py-1.5 font-semibold text-k-ink outline-none placeholder:text-k-ink-faint" />
                    <button type="submit" disabled={!p.text.trim() || p.busy} aria-label="Ask" className="k-btn !h-11 !w-11 !min-h-0 !rounded-full !p-0">
                      <ArrowUp className="h-5 w-5" strokeWidth={3} />
                    </button>
                  </div>
                  <p className="mt-1.5 px-2 text-cap font-bold text-k-ink-faint">Enter to send · Shift + Enter for a new line</p>
                </form>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

