// Super admin → AI engine. Everything AI in the app (tutor replies, hints,
// whiteboards and generated topics) runs on the Claude API — there are no
// local models. Here the super admin sets the API key (or relies on the
// server's ANTHROPIC_API_KEY), optionally overrides the model, and tests it.
import { CheckCircle2, Cpu, Key, RefreshCw, Save, Sparkles, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { getLlmStatus, testLlmConnection, updateLlmConfig, type LlmStatusResponse, type LlmTestResult } from "@/api/client";
import { ErrorNote, Field, GlassPanel, PageHeader, Pill, RAI, RaiButton, SectionTitle, errText, useToast } from "@/components/rai/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function AdminLlm() {
  const toast = useToast();
  const [status, setStatus] = useState<LlmStatusResponse | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [apiModel, setApiModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<LlmTestResult | null>(null);

  const load = () => {
    setLoadFailed(false);
    getLlmStatus()
      .then((s) => { setStatus(s); setApiModel(s.config.api_model ?? ""); })
      .catch(() => setLoadFailed(true));
  };
  useEffect(() => { load(); }, []);

  const save = async (clearKey = false) => {
    setSaving(true);
    try {
      await updateLlmConfig({ api_model: apiModel.trim() || null, api_key: clearKey ? "" : apiKey.trim() || undefined });
      setApiKey("");
      toast(clearKey ? "Saved API key removed" : "AI settings saved");
      load();
    } catch (e) { toast(errText(e), "error"); }
    finally { setSaving(false); }
  };

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    try { setTestResult(await testLlmConnection()); }
    catch (e) { setTestResult({ ok: false, provider: "claude", error: errText(e) }); }
    finally { setTesting(false); }
  };

  return (
    <div>
      <PageHeader eyebrow="Platform" title="AI engine"
        subtitle="Every AI feature runs on the Claude API: tutor replies, hints, whiteboards and generated topics. No local models are used." />

      {loadFailed && <div className="mb-4"><ErrorNote>Couldn't load the AI settings.</ErrorNote></div>}
      {!status && !loadFailed && <PageSkeleton header={false} panels={2} rows={3} form />}

      {status && (
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassPanel>
            <SectionTitle icon={Cpu} title="Status" />
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={status.key_source ? "mint" : "amber"}>
                {status.key_source ? <><CheckCircle2 className="w-3.5 h-3.5" /> Connected to Claude</> : <><AlertTriangle className="w-3.5 h-3.5" /> No API key</>}
              </Pill>
              {status.key_source && <Pill tone="violet">Model: {status.effective_model}</Pill>}
              {status.key_source === "environment" && <Pill tone="grey">Key from server settings</Pill>}
            </div>
            {!status.key_source && (
              <p className="mt-3 text-sm font-semibold" style={{ color: RAI.inkSoft }}>
                Without a key the tutor uses built-in fallback content and new topics can't be generated.
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <RaiButton size="sm" variant="soft" icon={<Sparkles className="w-4 h-4" />} busy={testing} onClick={test} disabled={!status.key_source}>
                Test connection
              </RaiButton>
              <RaiButton size="sm" variant="ghost" icon={<RefreshCw className="w-4 h-4" />} onClick={load}>Refresh</RaiButton>
            </div>
            {testResult && (
              <p className="mt-3 text-sm font-semibold" style={{ color: testResult.ok ? RAI.mintInk : RAI.blushInk }}>
                {testResult.ok ? `Claude replied: “${testResult.reply}”` : testResult.error}
              </p>
            )}
          </GlassPanel>

          <GlassPanel>
            <SectionTitle icon={Key} title="Claude API" subtitle="A key saved here takes priority over the server's ANTHROPIC_API_KEY." />
            <div className="space-y-3">
              <Field label="API key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
                placeholder={status.config.api_key_set ? `Saved: ${status.config.api_key_preview}` : "sk-ant-…"} />
              <Field label="Model (optional)" value={apiModel} onChange={(e) => setApiModel(e.target.value)}
                placeholder={status.default_model} hint={`Leave empty to use ${status.default_model}.`} />
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {status.config.api_key_set && (
                <RaiButton size="sm" variant="danger" onClick={() => save(true)} disabled={saving}>Remove saved key</RaiButton>
              )}
              <RaiButton size="sm" icon={<Save className="w-4 h-4" />} busy={saving} onClick={() => save(false)}>Save</RaiButton>
            </div>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
