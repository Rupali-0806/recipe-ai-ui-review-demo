// Teacher → Parent messages: every parent of a student in the teacher's
// classes (plus anyone who has already written), with the conversation.
import { MessageCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { teacherParentThread, teacherParentThreads, teacherReplyToParent, type ChatMessage, type ParentThread } from "@/api/portal";
import { ChatPanel } from "@/components/rai/Chat";
import { Avatar, EmptyState, GlassPanel, PageHeader, RAI, SearchBox, timeAgo } from "@/components/rai/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function TeacherMessages() {
  const [params, setParams] = useSearchParams();
  const [threads, setThreads] = useState<ParentThread[] | null>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [q, setQ] = useState("");
  const parentId = params.get("parent");

  useEffect(() => {
    teacherParentThreads().then((t) => {
      setThreads(t);
      if (!parentId && t.length) setParams({ parent: t[0].parent_id }, { replace: true });
    }).catch(() => setThreads([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!parentId) return;
    setMessages(null);
    teacherParentThread(parentId).then(setMessages).catch(() => setMessages([]));
  }, [parentId]);

  const thread = threads?.find((t) => t.parent_id === parentId) ?? null;
  const shown = useMemo(() => (threads ?? []).filter((t) =>
    !q || `${t.parent_name} ${t.student_name ?? ""}`.toLowerCase().includes(q.toLowerCase())), [threads, q]);

  if (!threads) return <PageSkeleton panels={2} rows={5} />;

  return (
    <>
      <PageHeader eyebrow="Teacher portal" title="Parent messages" subtitle="Talk with the parents of students in your classes." />
      {threads.length === 0 ? (
        <GlassPanel><EmptyState icon={MessageCircle} title="No parents linked yet"
          text="Parents appear here once your school admin links them to a student in one of your classes." /></GlassPanel>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <GlassPanel className="!p-3 self-start">
            <SearchBox value={q} onChange={setQ} placeholder="Find a parent or student" className="mb-2" />
            <div className="flex flex-col gap-1">
              {shown.length === 0 && <p className="text-sm px-3 py-4 text-center" style={{ color: RAI.inkSoft }}>No conversations match.</p>}
              {shown.map((t) => {
                const on = t.parent_id === parentId;
                return (
                  <button key={t.parent_id} type="button" onClick={() => setParams({ parent: t.parent_id })} aria-current={on ? "true" : undefined}
                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left border transition-all"
                    style={{ background: on ? "rgba(255,255,255,0.92)" : "transparent", borderColor: on ? `color-mix(in srgb, ${RAI.violet} 33%, transparent)` : "transparent" }}>
                    <Avatar name={t.parent_name} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{t.parent_name}</span>
                        {t.last_message_at && <span className="text-cap ml-auto shrink-0" style={{ color: RAI.inkSoft }}>{timeAgo(t.last_message_at)}</span>}
                      </span>
                      <span className="block text-cap truncate" style={{ color: RAI.inkSoft }}>
                        {t.student_name ? `Parent of ${t.student_name}` : "Parent"}{t.last_message ? ` · ${t.last_message}` : ""}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </GlassPanel>

          <GlassPanel delay={0.05}>
            {thread ? (
              <ChatPanel me="teacher" theirName={thread.parent_name} title={thread.parent_name}
                subtitle={thread.student_name ? `Parent of ${thread.student_name}` : undefined}
                messages={messages}
                emptyText={`Start the conversation with ${thread.parent_name}.`}
                onSend={async (body) => {
                  const m = await teacherReplyToParent(thread.parent_id, body, thread.student_id);
                  setMessages((list) => [...(list ?? []), m]);
                  setThreads((ts) => ts?.map((x) => (x.parent_id === thread.parent_id ? { ...x, last_message: body, last_message_at: m.created_at } : x)) ?? null);
                }} />
            ) : <EmptyState icon={MessageCircle} title="Pick a conversation" />}
          </GlassPanel>
        </div>
      )}
    </>
  );
}
