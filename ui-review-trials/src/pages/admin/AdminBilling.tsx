import { Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { listInvoices, markInvoice, type Invoice } from "@/api/client";
import { EmptyState, ErrorNote, GlassPanel, PageHeader, Pill, RAI, RaiButton, errText, useToast } from "@/components/rai/ui";
import { ListSkeleton } from "@/components/ui/Skeleton";

const STATUS_TONE = { paid: "mint", pending: "blue", overdue: "peach" } as const;

export function AdminBilling() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [failed, setFailed] = useState(false);
  const toast = useToast();

  const load = () => listInvoices().then((l) => { setInvoices(l); setFailed(false); }).catch(() => { setFailed(true); setInvoices((v) => v ?? []); });
  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <PageHeader eyebrow="Super admin" title="Billing" subtitle="Invoice records across all schools. No live payment gateway is connected." />

      <GlassPanel>
        {failed && <div className="mb-4"><ErrorNote>Couldn't load invoices.</ErrorNote></div>}
        {!invoices ? <ListSkeleton rows={4} avatar={false} /> : invoices.length === 0 ? (
          !failed && <EmptyState icon={Receipt} title="No invoices yet" />
        ) : (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="text-xs font-extrabold uppercase tracking-wide" style={{ color: RAI.inkSoft }}>
                  <th className="py-2">School</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Due</th>
                  <th className="py-2">Status</th>
                  <th className="py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderTop: `1px solid ${RAI.line}` }}>
                    <td className="py-3 font-bold" style={{ color: RAI.ink }}>{inv.organization_name}</td>
                    <td className="py-3" style={{ color: RAI.inkSoft }}>${inv.amount.toFixed(2)}</td>
                    <td className="py-3" style={{ color: RAI.inkSoft }}>{inv.due_date ?? "—"}</td>
                    <td className="py-3">
                      <Pill tone={STATUS_TONE[inv.status]} className="capitalize">{inv.status}</Pill>
                    </td>
                    <td className="py-3 text-right">
                      {inv.status !== "paid" && (
                        <RaiButton size="sm" variant="soft" onClick={() => markInvoice(inv.id, "paid").then(load).catch((e) => toast(errText(e, "Couldn’t update the invoice"), "error"))}>
                          Mark paid
                        </RaiButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </>
  );
}
