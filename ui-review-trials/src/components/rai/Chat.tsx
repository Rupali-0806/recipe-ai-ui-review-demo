// A teacher ↔ parent conversation: bubbles (mine on the right in the brand
// gradient, theirs on the left in white glass) and a composer.
import { motion } from "framer-motion";
import { Send } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChatMessage } from "@/api/portal";
import { Avatar, ErrorNote, RAI, RaiButton, errText } from "./ui";
import { ChatSkeleton } from "@/components/ui/Skeleton";

export function ChatPanel({ title, subtitle, messages, me, theirName, onSend, header, emptyText }: {
  title: string;
  subtitle?: string;
  messages: ChatMessage[] | null;
  me: "parent" | "teacher";
  theirName: string;
  onSend: (body: string) => Promise<void>;
  header?: ReactNode;
  emptyText?: string;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages?.length]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true); setError(null);
    try { await onSend(body); setText(""); } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col h-full min-h-[460px]">
      <div className="flex items-center gap-3 pb-4 border-b" style={{ borderColor: RAI.line }}>
        <Avatar name={theirName} size={40} />
        <div className="min-w-0 flex-1">
          <p className="font-display font-extrabold truncate" style={{ color: RAI.ink }}>{title}</p>
          {subtitle && <p className="text-xs truncate" style={{ color: RAI.inkFaint }}>{subtitle}</p>}
        </div>
        {header}
      </div>

      <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-2.5 min-h-[260px] max-h-[56vh]">
        {messages === null && <ChatSkeleton />}
        {messages?.length === 0 && (
          <p className="text-sm text-center my-auto px-6" style={{ color: RAI.inkSoft }}>{emptyText ?? "No messages yet — say hello."}</p>
        )}
        {messages?.map((m) => {
          const mine = m.sender_role === me;
          return (
            <motion.div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              <div className="max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed border"
                style={mine
                  ? { background: RAI.gradient, color: "#fff", borderColor: "transparent", borderBottomRightRadius: 6 }
                  : { background: "var(--rai-tile)", color: RAI.ink, borderColor: RAI.line, borderBottomLeftRadius: 6 }}>
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className="text-cap mt-1 text-right" style={{ opacity: 0.7 }}>
                  {new Date(m.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </motion.div>
          );
        })}
        <div ref={end} />
      </div>

      {error && <div className="mb-2"><ErrorNote>{error}</ErrorNote></div>}
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 pt-3 border-t" style={{ borderColor: RAI.line }}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Write a message…"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          className="flex-1 rounded-2xl px-4 py-2.5 border text-sm outline-none resize-none placeholder:text-[#8890B5]"
          style={{ borderColor: "rgba(31,36,64,0.14)", background: "var(--rai-tile)", color: RAI.ink }} />
        <RaiButton type="submit" busy={busy} disabled={!text.trim()} icon={<Send className="w-4 h-4" />}>Send</RaiButton>
      </form>
    </div>
  );
}
