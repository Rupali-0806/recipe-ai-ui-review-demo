import { BadgeCheck, Building2, Plus, User } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import {
  createSubscription,
  listOrganizations,
  listSubscriptions,
  updateSubscription,
  type Organization,
  type SubscriptionOut,
} from "@/api/client";
import { EmptyState, ErrorNote, Field, GlassPanel, Modal, PageHeader, Pill, RAI, RaiButton, SelectField, errText, useToast } from "@/components/rai/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function AdminSubscriptions() {
  const [subs, setSubs] = useState<SubscriptionOut[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    organization_id: "",
    type: "school" as "school" | "individual",
    plan: "standard",
    expires_at: "",
  });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const saveFailed = (e: unknown) => toast(errText(e, "Couldn’t update the subscription"), "error");

  const load = () => {
    Promise.all([listSubscriptions(), listOrganizations()])
      .then(([s, o]) => { setSubs(s); setOrgs(o); setLoadFailed(false); })
      .catch(() => { setLoadFailed(true); return null; })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (!form.organization_id && form.type === "school") return;
    setBusy(true);
    try {
      await createSubscription({
        organization_id: form.type === "school" ? form.organization_id : undefined,
        type: form.type,
        plan: form.plan,
        expires_at: form.expires_at || undefined,
      });
      setShowForm(false);
      setForm({ organization_id: "", type: "school", plan: "standard", expires_at: "" });
      load();
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  };

  // Inline plan/status pickers keep their tone so the table still reads at a glance.
  const tint = (bg: string, fg: string): CSSProperties => ({ background: bg, color: fg, borderColor: "transparent" });
  const statusStyle: Record<string, CSSProperties> = {
    active: tint(RAI.mint, RAI.mintInk),
    expired: tint(RAI.blush, RAI.blushInk),
    suspended: tint("rgba(31,36,64,0.06)", RAI.inkSoft),
  };

  const planStyle: Record<string, CSSProperties> = {
    trial: tint(RAI.amber, RAI.amberInk),
    standard: tint(`color-mix(in srgb, ${RAI.blue} 10%, transparent)`, RAI.blue),
    enterprise: tint(`color-mix(in srgb, ${RAI.violet} 11%, transparent)`, RAI.violet),
  };
  const inlineSelect = "rounded-full border px-2.5 py-1 text-xs font-bold outline-none focus:ring-4";

  if (loading) return <PageSkeleton panels={1} rows={6} />;

  return (
    <>
      <PageHeader eyebrow="Super admin" title="Subscriptions" subtitle="Manage school and individual student subscriptions."
        actions={<RaiButton icon={<Plus className="h-4 w-4" />} onClick={() => setShowForm(true)}>New Subscription</RaiButton>} />

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Create Subscription"
        footer={<>
          <RaiButton variant="soft" onClick={() => setShowForm(false)}>Cancel</RaiButton>
          <RaiButton onClick={submit} busy={busy}>Create</RaiButton>
        </>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Type" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as "school" | "individual" }))}>
            <option value="school">School</option>
            <option value="individual">Individual Student</option>
          </SelectField>
          {form.type === "school" && (
            <SelectField label="School" value={form.organization_id} onChange={(e) => setForm((f) => ({ ...f, organization_id: e.target.value }))}>
              <option value="">Select school…</option>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </SelectField>
          )}
          <SelectField label="Plan" value={form.plan} onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))}>
            <option value="trial">Trial</option>
            <option value="standard">Standard</option>
            <option value="enterprise">Enterprise</option>
          </SelectField>
          <Field label="Expires At (optional)" type="date" value={form.expires_at} onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))} />
        </div>
      </Modal>

      {loadFailed && <div className="mb-5"><ErrorNote>Couldn't load subscriptions.</ErrorNote></div>}

      <GlassPanel>
        {subs.length === 0 ? (
          <EmptyState icon={BadgeCheck} title="No subscriptions yet." />
        ) : (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="text-xs font-extrabold uppercase tracking-wide" style={{ color: RAI.inkSoft, borderBottom: `1px solid ${RAI.line}` }}>
                  <th className="py-2 pr-4">Entity</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Started</th>
                  <th className="py-2">Expires</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-[var(--rai-tile)]" style={{ borderBottom: `1px solid ${RAI.line}` }}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        {s.type === "school"
                          ? <Building2 className="h-4 w-4 shrink-0" style={{ color: RAI.violet }} />
                          : <User className="h-4 w-4 shrink-0" style={{ color: RAI.blue }} />}
                        <span className="font-bold" style={{ color: RAI.ink }}>{s.organization_name ?? s.student_id ?? "—"}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <Pill tone="grey" className="capitalize">{s.type}</Pill>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label="Plan"
                        value={s.plan}
                        onChange={(e) => updateSubscription(s.id, { plan: e.target.value }).then(load).catch(saveFailed)}
                        className={inlineSelect}
                        style={{ ...(planStyle[s.plan] ?? tint("rgba(255,255,255,0.7)", RAI.ink)), ["--tw-ring-color" as string]: "rgba(91,110,232,0.18)" }}
                      >
                        <option value="trial">Trial</option>
                        <option value="standard">Standard</option>
                        <option value="enterprise">Enterprise</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label="Status"
                        value={s.status}
                        onChange={(e) => updateSubscription(s.id, { status: e.target.value }).then(load).catch(saveFailed)}
                        className={inlineSelect}
                        style={{ ...(statusStyle[s.status] ?? tint("rgba(255,255,255,0.7)", RAI.ink)), ["--tw-ring-color" as string]: "rgba(91,110,232,0.18)" }}
                      >
                        <option value="active">Active</option>
                        <option value="expired">Expired</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4 text-xs whitespace-nowrap" style={{ color: RAI.inkSoft }}>
                      {new Date(s.started_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-xs whitespace-nowrap" style={{ color: RAI.inkSoft }}>
                      {s.expires_at ? new Date(s.expires_at).toLocaleDateString() : "No expiry"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <div className="mt-4 flex gap-2 items-center text-xs font-semibold" style={{ color: RAI.inkSoft }}>
        <BadgeCheck className="h-4 w-4" style={{ color: RAI.violet }} />
        <span>{subs.filter((s) => s.status === "active").length} active • {subs.filter((s) => s.type === "school").length} school • {subs.filter((s) => s.type === "individual").length} individual</span>
      </div>
    </>
  );
}
