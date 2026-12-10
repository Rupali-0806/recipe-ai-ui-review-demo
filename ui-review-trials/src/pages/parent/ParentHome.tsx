// Parent → My children: pick a child (if there are several) and see the
// same progress view their teacher sees, with a shortcut to message the teacher.
import { HeartHandshake, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { parentChildDetail, parentChildren, type StudentDetail, type StudentSummary } from "@/api/portal";
import { StudentProgressView } from "@/components/rai/StudentProgressView";
import { Avatar, EmptyState, ErrorNote, GlassPanel, PageHeader, RAI, RaiButton } from "@/components/rai/ui";
import { useAuth } from "@/context/AuthContext";
import { ListSkeleton, PageSkeleton } from "@/components/ui/Skeleton";

export function useParentChild() {
  const [params, setParams] = useSearchParams();
  const [children, setChildren] = useState<StudentSummary[] | null>(null);
  const childId = params.get("child");
  useEffect(() => {
    parentChildren().then(setChildren).catch(() => setChildren([]));
  }, []);
  useEffect(() => {
    if (children?.length && !children.some((c) => c.student_id === childId)) {
      setParams((p) => { const n = new URLSearchParams(p); n.set("child", children[0].student_id); return n; }, { replace: true });
    }
  }, [children, childId, setParams]);
  const child = children?.find((c) => c.student_id === childId) ?? null;
  const pick = (id: string) => setParams((p) => { const n = new URLSearchParams(p); n.set("child", id); return n; });
  return { children, child, pick };
}

export function ChildSwitcher({ kids, current, onPick }: { kids: StudentSummary[]; current: string | undefined; onPick: (id: string) => void }) {
  if (kids.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2 mb-5">
      {kids.map((k) => {
        const on = k.student_id === current;
        return (
          <button key={k.student_id} type="button" onClick={() => onPick(k.student_id)} aria-pressed={on}
            className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 border text-sm font-extrabold transition-all"
            style={{
              background: on ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)",
              borderColor: on ? `color-mix(in srgb, ${RAI.violet} 40%, transparent)` : "rgba(255,255,255,0.7)",
              boxShadow: on ? `0 0 0 3px color-mix(in srgb, ${RAI.violet} 13%, transparent)` : undefined, color: RAI.ink,
            }}>
            <Avatar name={k.full_name} size={28} /> {k.full_name.split(" ")[0]}
            {k.class_name && <span className="text-cap font-semibold" style={{ color: RAI.inkSoft }}>{k.class_name}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function ParentHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { children, child, pick } = useParentChild();
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [detailFailed, setDetailFailed] = useState(false);

  useEffect(() => {
    if (!child) return;
    setDetail(null);
    setDetailFailed(false);
    parentChildDetail(child.student_id).then(setDetail).catch(() => { setDetail(null); setDetailFailed(true); });
  }, [child]);

  if (!children) return <PageSkeleton tiles={3} panels={2} />;

  return (
    <>
      <PageHeader eyebrow="Parent portal" title={`Hello, ${user?.full_name?.split(" ")[0] ?? "there"}`}
        subtitle={children.length > 1 ? "Here's how your children are doing." : "Here's how your child is doing."}
        actions={child?.teacher_id && (
          <RaiButton icon={<MessageCircle className="w-4 h-4" />} onClick={() => navigate(`/parent/messages?child=${child.student_id}`)}>
            Message {child.teacher_name ?? "teacher"}
          </RaiButton>
        )} />
      {children.length === 0 ? (
        <GlassPanel><EmptyState icon={HeartHandshake} title="No child linked yet"
          text="Ask your school admin to link your account to your child's student login." /></GlassPanel>
      ) : (
        <>
          <ChildSwitcher kids={children} current={child?.student_id} onPick={pick} />
          {detail ? <StudentProgressView detail={detail} />
            : detailFailed ? <ErrorNote>Couldn't load {child?.full_name ?? "your child"}'s progress. Refresh the page to try again.</ErrorNote>
            : <ListSkeleton rows={3} avatar={false} />}
        </>
      )}
    </>
  );
}
