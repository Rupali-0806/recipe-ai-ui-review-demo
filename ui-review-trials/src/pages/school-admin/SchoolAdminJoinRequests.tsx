// School admin → Join requests: students who signed themselves up with a
// class join code. Approving creates their login in that class.
import { Check, Inbox, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { schoolApproveRequest, schoolRejectRequest, schoolSignupRequests, type SignupRequestRow } from "@/api/portal";
import { Avatar, EmptyState, GlassPanel, PageHeader, Pill, RAI, RaiButton, Tabs, errText, timeAgo, useToast } from "@/components/rai/ui";
import { useSchoolScope } from "./scope";
import { ListSkeleton } from "@/components/ui/Skeleton";

type Status = "pending" | "approved" | "rejected" | "all";

export function SchoolAdminJoinRequests() {
  const { orgId } = useSchoolScope();
  const toast = useToast();
  const [status, setStatus] = useState<Status>("pending");
  const [rows, setRows] = useState<SignupRequestRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    setRows(null);
    schoolSignupRequests(status, orgId).then(setRows).catch(() => setRows([]));
  }, [status, orgId]);
  useEffect(() => { load(); }, [load]);

  const decide = async (r: SignupRequestRow, approve: boolean) => {
    setBusy(r.id);
    try {
      if (approve) await schoolApproveRequest(r.id, orgId); else await schoolRejectRequest(r.id, orgId);
      toast(approve ? `${r.full_name} can now sign in — added to ${r.class_name}` : `${r.full_name}'s request declined`);
      setRows((l) => (status === "pending" ? l?.filter((x) => x.id !== r.id) : l?.map((x) => (x.id === r.id ? { ...x, status: approve ? "approved" : "rejected" } : x))) ?? null);
      // Lets the sidebar badge recount right away.
      window.dispatchEvent(new Event("rai:join-requests-changed"));
    } catch (e) { toast(errText(e), "error"); } finally { setBusy(null); }
  };

  return (
    <>
      <PageHeader eyebrow="School management" title="Join requests"
        subtitle="Students who signed up with a class join code wait here until you approve them." />
      <div className="mb-5">
        <Tabs value={status} onChange={setStatus} items={[
          { id: "pending", label: "Waiting" }, { id: "approved", label: "Approved" }, { id: "rejected", label: "Declined" }, { id: "all", label: "All" },
        ]} />
      </div>
      <GlassPanel>
        {!rows ? <ListSkeleton rows={4} /> : rows.length === 0 ? (
          <EmptyState icon={Inbox} title={status === "pending" ? "Nothing waiting" : "No requests here"}
            text={status === "pending" ? "When a student signs up with a class code, their request appears here." : undefined} />
        ) : (
          <div className="flex flex-col gap-2">
            {rows.map((r) => (
              <div key={r.id} className="rounded-2xl border p-3.5 flex flex-wrap items-center gap-x-4 gap-y-2" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
                <div className="flex items-center gap-3 min-w-0 flex-1 basis-56">
                  <Avatar name={r.full_name} size={40} />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{r.full_name}</p>
                    <p className="text-cap truncate" style={{ color: RAI.inkSoft }}>@{r.username} · {r.email}</p>
                  </div>
                </div>
                <div className="basis-48 flex-1">
                  <p className="text-sm font-bold" style={{ color: RAI.ink }}>{r.class_name}</p>
                  <p className="text-cap" style={{ color: RAI.inkSoft }}>{r.teacher_name ? `Teacher: ${r.teacher_name}` : ""} · {timeAgo(r.created_at)}</p>
                </div>
                {r.status === "pending" ? (
                  <div className="flex flex-wrap gap-2 ml-auto">
                    <RaiButton size="sm" variant="danger" icon={<X className="w-3.5 h-3.5" />} busy={busy === r.id} onClick={() => decide(r, false)}>Decline</RaiButton>
                    <RaiButton size="sm" variant="success" icon={<Check className="w-3.5 h-3.5" />} busy={busy === r.id} onClick={() => decide(r, true)}>Approve</RaiButton>
                  </div>
                ) : (
                  <Pill tone={r.status === "approved" ? "mint" : "blush"} className="ml-auto">{r.status === "approved" ? "Approved" : "Declined"}</Pill>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </>
  );
}
