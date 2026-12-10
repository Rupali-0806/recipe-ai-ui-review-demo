// Parent → Teacher comments: every comment the teacher has written about
// the selected child's progress, newest first.
import { HeartHandshake, MessageCircle, MessageSquareText } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStudentProgressDetail, type TeacherComment } from "@/api/portal";
import { Avatar, EmptyState, ErrorNote, GlassPanel, PageHeader, RAI, RaiButton, timeAgo } from "@/components/rai/ui";
import { ChildSwitcher, useParentChild } from "./ParentHome";
import { ListSkeleton, PageSkeleton } from "@/components/ui/Skeleton";

export function ParentComments() {
  const navigate = useNavigate();
  const { children, child, pick } = useParentChild();
  const [comments, setComments] = useState<TeacherComment[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!child) return;
    setComments(null);
    setFailed(false);
    getStudentProgressDetail(child.student_id).then((d) => setComments(d.comments)).catch(() => { setComments([]); setFailed(true); });
  }, [child]);

  if (!children) return <PageSkeleton panels={1} rows={4} />;

  return (
    <>
      <PageHeader eyebrow="Parent portal" title="Teacher comments" subtitle="What the teacher has noticed about your child's progress."
        actions={child?.teacher_id && (
          <RaiButton variant="soft" icon={<MessageCircle className="w-4 h-4" />} onClick={() => navigate(`/parent/messages?child=${child.student_id}`)}>Reply to teacher</RaiButton>
        )} />
      {children.length === 0 ? (
        <GlassPanel><EmptyState icon={HeartHandshake} title="No child linked yet" text="Ask your school admin to link your account to your child." /></GlassPanel>
      ) : (
        <>
          <ChildSwitcher kids={children} current={child?.student_id} onPick={pick} />
          <GlassPanel>
            {!comments ? <ListSkeleton rows={3} /> : failed ? <ErrorNote>Couldn't load the teacher's comments. Refresh the page to try again.</ErrorNote> : comments.length === 0 ? (
              <EmptyState icon={MessageSquareText} title="No comments yet" text="When the teacher writes about your child's progress, it shows up here." />
            ) : (
              <ol className="relative flex flex-col gap-4 pl-6">
                <span aria-hidden className="absolute left-2 top-2 bottom-2 w-0.5 rounded-full" style={{ background: `color-mix(in srgb, ${RAI.violet} 20%, transparent)` }} />
                {comments.map((c) => (
                  <li key={c.id} className="relative">
                    <span aria-hidden className="absolute -left-[22px] top-4 w-3 h-3 rounded-full border-2 border-white" style={{ background: RAI.violet }} />
                    <div className="rounded-2xl p-4 border" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Avatar name={c.teacher_name} size={28} />
                        <span className="text-sm font-extrabold" style={{ color: RAI.ink }}>{c.teacher_name}</span>
                        <span className="text-xs ml-auto" style={{ color: RAI.inkSoft }}>
                          {new Date(c.created_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })} · {timeAgo(c.created_at)}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: RAI.ink }}>{c.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </GlassPanel>
        </>
      )}
    </>
  );
}
