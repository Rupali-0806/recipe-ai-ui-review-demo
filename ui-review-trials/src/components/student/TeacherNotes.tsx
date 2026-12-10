import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getStudentFeedback, markFeedbackRead, resolveStudentId, type FeedbackMessageOut } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { RAI } from "@/components/rai/ui";

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** Notification bell (unread comment count) with a dropdown of teacher
 * comments. StudentLayout renders this once for desktop (in the sidebar) and
 * once for mobile (in the top header) — CSS shows only whichever is on
 * screen, so two mounted instances here is harmless (each just manages its
 * own dropdown). The auto-popup used to live in this component too, but that
 * put the same fixed full-screen overlay behind both instances at once —
 * dismissing one left the other's identical-looking copy still capturing
 * every click on the page. See TeacherFeedbackPopup, mounted once. */
export function TeacherNotes({ align = "right" }: {
  /** Which edge of the bell the dropdown lines up with; "left" opens it rightwards. */
  align?: "left" | "right";
} = {}) {
  const { user } = useAuth();
  const studentId = resolveStudentId(user);
  const [notes, setNotes] = useState<FeedbackMessageOut[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!studentId) return;
    getStudentFeedback(studentId).then(setNotes).catch(() => null);
  }, [studentId]);

  const unread = notes.filter((n) => !n.read_by_student);

  useEffect(() => {
    if (!panelOpen) return;
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setPanelOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [panelOpen]);

  const markRead = (id: string) => {
    markFeedbackRead(id).then(() => {
      setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, read_by_student: true } : n)));
    }).catch(() => null);
  };

  const markAllRead = () => {
    unread.forEach((n) => markFeedbackRead(n.id).catch(() => null));
    setNotes((ns) => ns.map((n) => ({ ...n, read_by_student: true })));
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setPanelOpen((v) => !v)}
        className="relative rounded-full p-2 transition-colors hover:bg-white/80"
        style={{ background: "rgba(255,255,255,0.7)", color: RAI.ink }}
        aria-label="Notifications from your teacher"
        aria-expanded={panelOpen}
      >
        <Bell className="h-5 w-5" />
        {unread.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-cap font-extrabold text-white"
            style={{ background: RAI.blushInk }}>
            {unread.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {panelOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className={`absolute ${align === "left" ? "left-0" : "right-0"} z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] max-h-96 overflow-y-auto rounded-2xl border`}
            style={{ background: "rgba(255,255,255,0.96)", borderColor: RAI.line, backdropFilter: "blur(18px)", boxShadow: "0 24px 60px -20px rgba(35,40,80,0.45)" }}
          >
            <div className="sticky top-0 flex items-center justify-between border-b px-4 py-3"
              style={{ background: "rgba(255,255,255,0.96)", borderColor: RAI.line }}>
              <p className="font-display text-sm font-extrabold" style={{ color: RAI.ink }}>From your teacher</p>
              {unread.length > 0 && (
                <button type="button" onClick={markAllRead} className="text-xs font-bold hover:underline" style={{ color: RAI.blue }}>
                  Mark all read
                </button>
              )}
            </div>
            {notes.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs font-semibold" style={{ color: RAI.inkSoft }}>No messages yet.</p>
            ) : (
              <ul>
                {notes.map((n) => (
                  <li key={n.id} className="border-t first:border-t-0" style={{ borderColor: RAI.line }}>
                    <button
                      type="button"
                      onClick={() => !n.read_by_student && markRead(n.id)}
                      className="w-full text-left px-4 py-3 transition-colors"
                      style={{ background: !n.read_by_student ? `color-mix(in srgb, ${RAI.violet} 7%, transparent)` : "transparent" }}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold" style={{ color: RAI.ink }}>{n.teacher_name}</span>
                        <span className="text-cap shrink-0" style={{ color: RAI.inkSoft }}>{timeAgo(n.created_at)}</span>
                      </span>
                      <span className="block mt-1 text-sm" style={{ color: RAI.inkSoft }}>{n.body}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
