import { AnimatePresence, motion } from "framer-motion";
import { MessageCircleHeart, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getStudentFeedback, markFeedbackRead, resolveStudentId, type FeedbackMessageOut } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { RAI, RaiButton } from "@/components/rai/ui";

/** One-time popup shown the first time new unread teacher comments are seen
 * after logging in — so a teacher's comment reliably surfaces to the student
 * instead of only living in the TeacherNotes bell menu they might never open.
 * Mounted exactly once by StudentLayout (unlike the bell, which is mounted
 * twice — once for the desktop sidebar, once for the mobile header — CSS
 * just shows whichever fits). This has to be a singleton: it's a fixed
 * full-screen overlay, so two instances stack pixel-identically, and
 * dismissing one used to leave the other's invisible-looking twin still
 * capturing every click on the page. */
export function TeacherFeedbackPopup() {
  const { user } = useAuth();
  const studentId = resolveStudentId(user);
  const [notes, setNotes] = useState<FeedbackMessageOut[]>([]);
  const [autoPopupShown, setAutoPopupShown] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    getStudentFeedback(studentId).then(setNotes).catch(() => null);
  }, [studentId]);

  const unread = notes.filter((n) => !n.read_by_student);

  useEffect(() => {
    if (!autoPopupShown && notes.length > 0 && unread.length > 0) {
      setAutoPopupShown(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes]);

  const markAllRead = () => {
    unread.forEach((n) => markFeedbackRead(n.id).catch(() => null));
    setNotes((ns) => ns.map((n) => ({ ...n, read_by_student: true })));
  };

  const title = unread.length === 1 ? "New message from your teacher" : `${unread.length} new messages from your teachers`;

  return (
    <AnimatePresence>
      {autoPopupShown && unread.length > 0 && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(31,36,64,0.28)", backdropFilter: "blur(3px)" }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-label={title}
            initial={{ scale: 0.94, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 12 }}
            className="relative w-full max-w-md rounded-[28px] border p-6 sm:p-7"
            style={{ background: "rgba(255,255,255,0.92)", borderColor: "rgba(255,255,255,0.9)", backdropFilter: "blur(22px)", boxShadow: "0 30px 80px -20px rgba(35,40,80,0.45)" }}
          >
            <button
              type="button"
              onClick={() => setAutoPopupShown(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-black/5"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" style={{ color: RAI.inkSoft }} />
            </button>
            <div className="mb-4 mr-8 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold"
              style={{ background: `color-mix(in srgb, ${RAI.violet} 11%, transparent)`, color: RAI.violet }}>
              <MessageCircleHeart className="h-3.5 w-3.5" />
              {title}
            </div>
            <ul className="space-y-3 max-h-64 overflow-y-auto">
              {unread.map((n) => (
                <li key={n.id} className="rounded-2xl border p-3" style={{ background: "rgba(255,255,255,0.72)", borderColor: RAI.line }}>
                  <p className="text-xs font-extrabold" style={{ color: RAI.ink }}>{n.teacher_name}</p>
                  <p className="mt-1 text-sm" style={{ color: RAI.inkSoft }}>{n.body}</p>
                </li>
              ))}
            </ul>
            <RaiButton
              size="lg"
              onClick={() => { markAllRead(); setAutoPopupShown(false); }}
              className="mt-6 w-full"
            >
              Got it, thanks!
            </RaiButton>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
