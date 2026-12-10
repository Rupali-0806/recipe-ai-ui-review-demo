// Super admin → Claude usage: what the Claude API is used for and what it costs.
// The app logs every call (model, feature, tokens) and estimates its cost from
// list prices; with an Admin API key saved here it also shows what Anthropic
// actually billed (the organization's Cost Report). There is no API for the
// prepaid credit balance, so the super admin enters what was bought and the
// panel subtracts what has been spent since. See backend/app/routers/claude_usage.py.
import { AlertTriangle, CalendarDays, Coins, Cpu, KeyRound, Layers, ListOrdered, Receipt, RefreshCw, Settings2, Wallet, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  getBilledCosts, getClaudeUsage, updateUsageSettings, type BilledCosts, type ClaudeUsage, type UsageCredits,
} from "@/api/portal";
import {
  EmptyState, ErrorNote, Field, GlassPanel, Modal, PageHeader, Pill, RAI, RaiButton, SectionTitle, StatTile, errText, timeAgo, useToast,
} from "@/components/rai/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";

const RANGES = [7, 30, 90] as const;
// One series per chart, so one colour (validated for contrast on the panel surface).
const BAR = "#7d6fea";

/** Dollars: cents for normal amounts, more places for tiny ones so they don't read as $0.00. */
export function usd(v: number) {
  if (v === 0) return "$0.00";
  if (Math.abs(v) < 0.01) return `$${v.toFixed(4)}`;
  return v.toLocaleString(undefined, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
const tokens = (v: number) => Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(v);
const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

export function AdminUsage() {
  const toast = useToast();
  const [days, setDays] = useState<number>(30);
  const [usage, setUsage] = useState<ClaudeUsage | null>(null);
  const [billed, setBilled] = useState<BilledCosts | null>(null);
  const [failed, setFailed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getClaudeUsage(days).then(setUsage).catch(() => setFailed(true));
    setBilled(null);
    getBilledCosts(days).then(setBilled).catch((e) => setBilled({ available: false, reason: "error", error: errText(e) }));
  }, [days]);
  useEffect(() => { load(); }, [load]);

  if (!usage && !failed) return <PageSkeleton tiles={4} panels={3} />;

  // Billed figures win where Anthropic has them; the app's own log is the estimate.
  const credits: (UsageCredits & { billed: boolean }) | null = billed?.available && billed.credits
    ? { ...billed.credits, billed: true }
    : usage?.credits ? { ...usage.credits, billed: false } : null;

  return (
    <div>
      <PageHeader eyebrow="Platform" title="Claude usage"
        subtitle="What the Claude API is used for and what it costs: every tutor reply, doubt, guide and generated topic."
        actions={<>
          <div role="radiogroup" aria-label="Time range" className="inline-flex rounded-full p-1 border" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
            {RANGES.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={days === r} onClick={() => setDays(r)}
                className="rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors"
                style={days === r ? { background: RAI.gradient, color: "#fff" } : { color: RAI.ink }}>
                {r} days
              </button>
            ))}
          </div>
          <RaiButton size="sm" variant="ghost" icon={<RefreshCw className="w-4 h-4" />} onClick={load}>Refresh</RaiButton>
          <RaiButton size="sm" variant="soft" icon={<Settings2 className="w-4 h-4" />} onClick={() => setSettingsOpen(true)}>Credits &amp; key</RaiButton>
        </>} />

      {failed && <div className="mb-5"><ErrorNote>Couldn't load Claude usage.</ErrorNote></div>}

      {usage && (
        <>
          <CreditsPanel credits={credits} onSet={() => setSettingsOpen(true)} />

          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-5">
            <StatTile icon={Zap} label="Spent today" value={usd(usage.today.cost_usd)} hint={`${usage.today.calls.toLocaleString()} calls`} />
            <StatTile icon={CalendarDays} label="This month" value={usd(usage.this_month.cost_usd)} hint={`${usage.this_month.calls.toLocaleString()} calls`} accent={RAI.blue} delay={0.04} />
            <StatTile icon={Coins} label={`Last ${days} days`} value={usd(usage.totals.cost_usd)} hint={`${usage.totals.calls.toLocaleString()} calls`} accent={RAI.navy} delay={0.08} />
            <StatTile icon={Cpu} label={`Tokens, last ${days} days`}
              value={tokens(usage.totals.input_tokens + usage.totals.cache_read_tokens + usage.totals.cache_write_5m_tokens + usage.totals.cache_write_1h_tokens + usage.totals.output_tokens)}
              hint={`${tokens(usage.totals.input_tokens + usage.totals.cache_read_tokens + usage.totals.cache_write_5m_tokens + usage.totals.cache_write_1h_tokens)} in · ${tokens(usage.totals.output_tokens)} out`}
              accent={RAI.peachInk} delay={0.12} />
          </div>

          <GlassPanel className="mb-5">
            <SectionTitle icon={Coins} title="Daily spend (estimated)"
              subtitle="From this app's own record of every call, at Anthropic's list prices. Days are in UTC." />
            {usage.totals.calls === 0
              ? <EmptyState icon={Coins} title="No Claude calls in this period" text="Calls are recorded from now on, as students and admins use the AI features." />
              : <DailyBars data={usage.daily} label="Estimated spend" />}
            {usage.unpriced_calls > 0 && (
              <p className="mt-3 text-xs font-semibold" style={{ color: RAI.peachInk }}>
                {usage.unpriced_calls} call{usage.unpriced_calls === 1 ? "" : "s"} used a model without a known price and {usage.unpriced_calls === 1 ? "isn't" : "aren't"} included.
              </p>
            )}
          </GlassPanel>

          <BilledPanel billed={billed} days={days} estimate={usage.totals.cost_usd} onAddKey={() => setSettingsOpen(true)} />

          <div className="grid gap-5 lg:grid-cols-2 mb-5">
            <GlassPanel>
              <SectionTitle icon={Layers} title="Spend by feature" subtitle={`Last ${days} days, estimated`} />
              <Ranked rows={usage.by_feature} empty="No calls yet." />
            </GlassPanel>
            <GlassPanel>
              <SectionTitle icon={Cpu} title="Spend by model" subtitle={`Last ${days} days, estimated`} />
              <Ranked rows={usage.by_model} empty="No calls yet." />
            </GlassPanel>
          </div>

          <GlassPanel>
            <SectionTitle icon={ListOrdered} title="Recent calls" subtitle="The latest 25 in this period" />
            {usage.recent.length === 0 ? <EmptyState icon={ListOrdered} title="No calls yet." /> : (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="text-xs font-extrabold uppercase tracking-wide" style={{ color: RAI.inkSoft, borderBottom: `1px solid ${RAI.line}` }}>
                      <th className="py-2 pr-4">When</th><th className="py-2 pr-4">Feature</th><th className="py-2 pr-4">Model</th>
                      <th className="py-2 pr-4 text-right">Tokens in</th><th className="py-2 pr-4 text-right">Tokens out</th><th className="py-2 text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.recent.map((r) => (
                      <tr key={r.id} className="transition-colors hover:bg-[var(--rai-tile)]" style={{ borderBottom: `1px solid ${RAI.line}` }}>
                        <td className="py-2.5 pr-4 text-xs whitespace-nowrap" style={{ color: RAI.inkSoft }} title={new Date(r.created_at).toLocaleString()}>{timeAgo(r.created_at)}</td>
                        <td className="py-2.5 pr-4 font-bold" style={{ color: RAI.ink }}>{r.feature}</td>
                        <td className="py-2.5 pr-4 font-mono text-xs" style={{ color: RAI.inkSoft }}>{r.model}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums" style={{ color: RAI.ink }}>{r.input_tokens.toLocaleString()}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums" style={{ color: RAI.ink }}>{r.output_tokens.toLocaleString()}</td>
                        <td className="py-2.5 text-right font-bold tabular-nums" style={{ color: RAI.ink }}>{r.cost_usd == null ? "—" : usd(r.cost_usd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs font-semibold" style={{ color: RAI.inkFaint }}>
              All time: {usage.all_time.calls.toLocaleString()} calls, {usd(usage.all_time.cost_usd)} estimated.
            </p>
          </GlassPanel>

          <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} usage={usage}
            onSaved={(msg) => { toast(msg); setSettingsOpen(false); load(); }} />
        </>
      )}
    </div>
  );
}

/** Prepaid credit: what is left of what was bought, as a meter. */
function CreditsPanel({ credits, onSet }: { credits: (UsageCredits & { billed: boolean }) | null; onSet: () => void }) {
  if (!credits) {
    return (
      <GlassPanel className="mb-5">
        <div className="flex flex-wrap items-center gap-3">
          <Wallet className="w-5 h-5" style={{ color: RAI.violet }} />
          <p className="flex-1 min-w-[220px] text-sm font-semibold" style={{ color: RAI.inkSoft }}>
            Add the credit you bought on the Claude Console to see how much is left.
          </p>
          <RaiButton size="sm" variant="soft" onClick={onSet}>Add credit</RaiButton>
        </div>
      </GlassPanel>
    );
  }
  const used = credits.balance_usd > 0 ? Math.min(1, Math.max(0, credits.spent_since / credits.balance_usd)) : 1;
  const low = credits.remaining <= credits.balance_usd * 0.15;
  return (
    <GlassPanel className="mb-5">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: RAI.violet }}>Credits left</p>
          <p className="font-display text-4xl font-extrabold leading-tight" style={{ color: RAI.ink }}>{usd(credits.remaining)}</p>
        </div>
        <p className="flex-1 min-w-[220px] text-sm font-semibold pb-1" style={{ color: RAI.inkSoft }}>
          {usd(credits.spent_since)} spent of {usd(credits.balance_usd)}
          {credits.as_of && <> since {new Date(credits.as_of).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</>}
          {" · "}{credits.billed ? "as billed by Anthropic" : "estimated from this app's calls"}
        </p>
        {low && <Pill tone="peach"><AlertTriangle className="w-3.5 h-3.5" /> Running low</Pill>}
        <RaiButton size="sm" variant="ghost" onClick={onSet}>Update</RaiButton>
      </div>
      <div className="mt-3 h-2.5 rounded-full overflow-hidden" style={{ background: "rgba(31,36,64,0.08)" }}
        role="meter" aria-valuemin={0} aria-valuemax={credits.balance_usd} aria-valuenow={Math.max(0, credits.remaining)} aria-label="Credits left">
        <div className="h-full rounded-full" style={{ width: `${(1 - used) * 100}%`, background: BAR }} />
      </div>
    </GlassPanel>
  );
}

/** What Anthropic billed: the organization's Cost Report. */
function BilledPanel({ billed, days, estimate, onAddKey }: { billed: BilledCosts | null; days: number; estimate: number; onAddKey: () => void }) {
  return (
    <GlassPanel className="mb-5">
      <SectionTitle icon={Receipt} title="Billed by Anthropic"
        subtitle="The real charge from Anthropic's Cost Report, for every API key in your organization." />
      {!billed && <p className="text-sm font-semibold" style={{ color: RAI.inkSoft }}>Loading the Cost Report…</p>}
      {billed && !billed.available && billed.reason === "no_key" && (
        <div className="flex flex-wrap items-center gap-3">
          <KeyRound className="w-5 h-5" style={{ color: RAI.violet }} />
          <p className="flex-1 min-w-[240px] text-sm font-semibold" style={{ color: RAI.inkSoft }}>
            Add an Admin API key (it starts <span className="font-mono">sk-ant-admin</span>, made by an organization admin in the Claude Console) to see the billed amount. Your regular API key can't read billing.
          </p>
          <RaiButton size="sm" variant="soft" onClick={onAddKey}>Add Admin API key</RaiButton>
        </div>
      )}
      {billed && !billed.available && billed.reason === "error" && <ErrorNote>Couldn't read the Cost Report. {billed.error}</ErrorNote>}
      {billed?.available && (
        <>
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 mb-3">
            <p className="font-display text-3xl font-extrabold" style={{ color: RAI.ink }}>{usd(billed.total_usd)}</p>
            <p className="text-sm font-semibold" style={{ color: RAI.inkSoft }}>billed in the last {days} days · this app's estimate {usd(estimate)}</p>
          </div>
          <DailyBars data={billed.daily} label="Billed" />
          {billed.by_model.length > 0 && (
            <div className="mt-4 grid gap-5 lg:grid-cols-2">
              <div><p className="mb-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: RAI.inkSoft }}>By model</p><Ranked rows={billed.by_model} /></div>
              <div><p className="mb-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: RAI.inkSoft }}>By kind of token</p>
                <Ranked rows={billed.by_type.map((t) => ({ ...t, name: TOKEN_TYPE[t.name] ?? t.name }))} /></div>
            </div>
          )}
          <p className="mt-3 text-xs font-semibold" style={{ color: RAI.inkFaint }}>{billed.note}</p>
        </>
      )}
    </GlassPanel>
  );
}

const TOKEN_TYPE: Record<string, string> = {
  uncached_input_tokens: "Input", output_tokens: "Output", cache_read_input_tokens: "Cache reads",
  "cache_creation.ephemeral_5m_input_tokens": "Cache writes (5 min)", "cache_creation.ephemeral_1h_input_tokens": "Cache writes (1 hour)",
  web_search: "Web search", code_execution: "Code execution", session_usage: "Sessions",
};

/** Spend per day: one series, so one colour; hover a bar for the day's figure. */
function DailyBars({ data, label }: { data: { date: string; cost_usd: number; calls?: number }[]; label: string }) {
  const many = data.length > 31;
  return (
    <div className="h-56" role="img" aria-label={`${label} per day`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap={many ? 1 : "18%"}>
          <CartesianGrid vertical={false} stroke="rgba(31,36,64,0.07)" />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: "#6b7090" }} tickLine={false} axisLine={{ stroke: "rgba(31,36,64,0.15)" }}
            interval="preserveStartEnd" minTickGap={24} />
          <YAxis tickFormatter={(v: number) => (v >= 1 ? `$${v.toFixed(0)}` : `$${v.toFixed(2)}`)} tick={{ fontSize: 11, fill: "#6b7090" }}
            tickLine={false} axisLine={false} width={52} allowDecimals />
          <Tooltip cursor={{ fill: "rgba(125,111,234,0.08)" }} content={(p) => <DayTip active={p.active} payload={p.payload as DayPoint[] | undefined} label={label} />} />
          <Bar dataKey="cost_usd" name={label} fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

type DayPoint = { payload: { date: string; cost_usd: number; calls?: number } };
function DayTip({ active, payload, label }: { active?: boolean; payload?: DayPoint[]; label: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border px-3 py-2 text-xs shadow-lg" style={{ background: "var(--rai-card)", borderColor: RAI.line, color: RAI.ink }}>
      <p className="font-extrabold">{shortDate(d.date)}</p>
      <p className="font-semibold" style={{ color: RAI.inkSoft }}>{label}: <b style={{ color: RAI.ink }}>{usd(d.cost_usd)}</b></p>
      {d.calls != null && <p className="font-semibold" style={{ color: RAI.inkSoft }}>{d.calls.toLocaleString()} calls</p>}
    </div>
  );
}

/** A ranked list: one bar per row, longest first, the value beside it. */
function Ranked({ rows, empty = "Nothing yet." }: { rows: { name: string; cost_usd: number; calls?: number; input_tokens?: number; output_tokens?: number }[]; empty?: string }) {
  if (rows.length === 0) return <p className="text-sm font-semibold" style={{ color: RAI.inkSoft }}>{empty}</p>;
  const max = Math.max(...rows.map((r) => r.cost_usd), 0);
  return (
    <ul className="space-y-2.5">
      {rows.slice(0, 8).map((r) => (
        <li key={r.name}>
          <div className="flex items-baseline gap-3">
            <span className="flex-1 min-w-0 truncate text-sm font-bold" style={{ color: RAI.ink }} title={r.name}>{r.name}</span>
            <span className="text-sm font-extrabold tabular-nums" style={{ color: RAI.ink }}>{usd(r.cost_usd)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full" style={{ background: "rgba(31,36,64,0.06)" }}>
            <div className="h-full rounded-full" style={{ width: `${max > 0 ? Math.max(2, (r.cost_usd / max) * 100) : 0}%`, background: BAR }} />
          </div>
          {r.calls != null && (
            <p className="mt-0.5 text-xs font-semibold" style={{ color: RAI.inkFaint }}>
              {r.calls.toLocaleString()} calls · {tokens(r.input_tokens ?? 0)} in · {tokens(r.output_tokens ?? 0)} out
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function SettingsModal({ open, onClose, usage, onSaved }: { open: boolean; onClose: () => void; usage: ClaudeUsage; onSaved: (msg: string) => void }) {
  const s = usage.settings;
  const [adminKey, setAdminKey] = useState("");
  const [credit, setCredit] = useState("");
  const [asOf, setAsOf] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setAdminKey(""); setError(null);
    setCredit(s.credit_balance_usd != null ? String(s.credit_balance_usd) : "");
    setAsOf((s.credit_as_of ?? new Date().toISOString()).slice(0, 10));
  }, [open, s]);

  const save = async (body: Parameters<typeof updateUsageSettings>[0], msg: string) => {
    setBusy(true); setError(null);
    try { await updateUsageSettings(body); onSaved(msg); }
    catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  };
  const amount = Number(credit);
  const creditValid = credit.trim() !== "" && Number.isFinite(amount) && amount >= 0;

  return (
    <Modal open={open} onClose={onClose} width={560} title="Credits and billing key"
      subtitle="Both stay on this server. The key is never shown again after saving."
      footer={<>
        <RaiButton variant="soft" onClick={onClose}>Close</RaiButton>
        <RaiButton busy={busy} disabled={!adminKey.trim() && !creditValid}
          onClick={() => save({
            ...(adminKey.trim() ? { admin_api_key: adminKey.trim() } : {}),
            ...(creditValid ? { credit_balance_usd: amount, credit_as_of: new Date(`${asOf}T00:00:00Z`).toISOString() } : {}),
          }, "Saved")}>Save</RaiButton>
      </>}>
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-extrabold" style={{ color: RAI.ink }}>Prepaid credit</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Credit bought (USD)" type="number" min={0} step="0.01" value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="e.g. 100" />
            <Field label="Bought on" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
          </div>
          <p className="mt-1.5 text-xs font-semibold" style={{ color: RAI.inkFaint }}>
            Use your balance from the Claude Console's Billing page. Spending from that day on is taken off it.
          </p>
          {s.credit_balance_usd != null && (
            <button type="button" className="mt-2 text-xs font-bold underline" style={{ color: RAI.blushInk }} disabled={busy}
              onClick={() => save({ clear_credit: true }, "Credit removed")}>Remove the credit</button>
          )}
        </div>
        <div>
          <p className="mb-2 text-sm font-extrabold" style={{ color: RAI.ink }}>Admin API key (for the billed amount)</p>
          <Field label="Admin API key" type="password" autoComplete="off" value={adminKey} onChange={(e) => setAdminKey(e.target.value)}
            placeholder={s.admin_key_set ? `Saved: ${s.admin_key_preview}` : "sk-ant-admin…"} />
          <p className="mt-1.5 text-xs font-semibold" style={{ color: RAI.inkFaint }}>
            Read-only use: this panel only reads the Cost Report with it.
          </p>
          {s.admin_key_set && (
            <button type="button" className="mt-2 text-xs font-bold underline" style={{ color: RAI.blushInk }} disabled={busy}
              onClick={() => save({ admin_api_key: "" }, "Admin API key removed")}>Remove the saved key</button>
          )}
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Modal>
  );
}
