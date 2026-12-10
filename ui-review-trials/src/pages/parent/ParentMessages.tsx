// Parent → Messages: the conversation with the selected child's teacher.
import { HeartHandshake, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { parentMessages, parentSendMessage, type ChatMessage } from "@/api/portal";
import { ChatPanel } from "@/components/rai/Chat";
import { EmptyState, GlassPanel, PageHeader } from "@/components/rai/ui";
import { ChildSwitcher, useParentChild } from "./ParentHome";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function ParentMessages() {
  const { children, child, pick } = useParentChild();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);

  useEffect(() => {
    if (!child?.teacher_id) return;
    setMessages(null);
    parentMessages(child.teacher_id).then(setMessages).catch(() => setMessages([]));
  }, [child?.teacher_id]);

  if (!children) return <PageSkeleton panels={1} rows={4} />;

  return (
    <>
      <PageHeader eyebrow="Parent portal" title="Messages" subtitle="Try messaging a sample teacher. Demo messages stay in your session." />
      {children.length === 0 ? (
        <GlassPanel><EmptyState icon={HeartHandshake} title="No child linked yet" text="Ask your school admin to link your account to your child." /></GlassPanel>
      ) : (
        <>
          <ChildSwitcher kids={children} current={child?.student_id} onPick={pick} />
          <GlassPanel>
            {child && child.teacher_id ? (
              <ChatPanel me="parent" theirName={child.teacher_name ?? "Teacher"} title={child.teacher_name ?? "Teacher"}
                subtitle={`${child.full_name}'s teacher${child.class_name ? ` · ${child.class_name}` : ""}`}
                messages={messages}
                emptyText={`Say hello to ${child.teacher_name ?? "the teacher"} — they'll reply here.`}
                onSend={async (body) => {
                  const m = await parentSendMessage(child.teacher_id!, body, child.student_id);
                  setMessages((list) => [...(list ?? []), m]);
                }} />
            ) : (
              <EmptyState icon={MessageCircle} title="No teacher yet" text={`${child?.full_name ?? "Your child"} hasn't been placed in a class yet.`} />
            )}
          </GlassPanel>
        </>
      )}
    </>
  );
}
