// Teacher → one student: the full progress view, a comment composer, and a
// shortcut to message the student's parents.
import { ArrowLeft, MessageCircle, Send, UserX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { teacherSendComment, teacherStudentDetail, type StudentDetail } from "@/api/portal";
import { StudentProgressView } from "@/components/rai/StudentProgressView";
import { EmptyState, ErrorNote, GlassPanel, RAI, RaiButton, TextArea, errText, useToast } from "@/components/rai/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function TeacherStudentDetail() {
  const { studentId = "" } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [detail, setDetail] = useState<StudentDetail | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => teacherStudentDetail(studentId).then(setDetail).catch(() => setDetail(null)), [studentId]);
  useEffect(() => { setDetail(undefined); load(); }, [load]);

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true); setError(null);
    try {
      await teacherSendComment(studentId, text.trim());
      setText("");
      toast("Comment sent to the student and their parents");
      load();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <RaiButton size="sm" variant="soft" className="mb-4" icon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate(-1)}>
        Back
      </RaiButton>
      {detail === undefined && <PageSkeleton tiles={4} panels={2} />}
      {detail === null && <GlassPanel><EmptyState icon={UserX} title="Student not found" text="They may have left your class." /></GlassPanel>}
      {detail && (
        <StudentProgressView detail={detail}
          headerActions={detail.parents.length > 0 && (
            <RaiButton variant="soft" icon={<MessageCircle className="w-4 h-4" />}
              onClick={() => navigate(`/teacher/messages?parent=${detail.parents[0].parent_id}`)}>
              Message {detail.parents.length > 1 ? "parents" : detail.parents[0].full_name}
            </RaiButton>
          )}
          commentBox={
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mb-4">
              <TextArea rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label="Comment"
                placeholder={`Write a comment about ${detail.full_name.split(" ")[0]}'s progress…`} />
              {error && <div className="mt-2"><ErrorNote>{error}</ErrorNote></div>}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                <p className="text-cap" style={{ color: RAI.inkSoft }}>Seen by the student and their parents.</p>
                <RaiButton type="submit" size="sm" busy={busy} disabled={!text.trim()} icon={<Send className="w-3.5 h-3.5" />}>Send</RaiButton>
              </div>
            </form>
          } />
      )}
    </>
  );
}
