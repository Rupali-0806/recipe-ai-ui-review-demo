// Super admin → one school → Content: choose which learning content the school
// can use. Until something is assigned here, the school's students see it locked.
import { BookOpen, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { schoolContent, setSchoolContent, type ContentAssignment, type ContentKey } from "@/api/portal";
import { ErrorNote, GlassPanel, Pill, RAI, RaiButton, errText, useToast } from "@/components/rai/ui";

export function AdminSchoolContent() {
  const { orgId = "" } = useParams<{ orgId: string }>();
  const toast = useToast();
  const [data, setData] = useState<ContentAssignment | null>(null);
  const [picked, setPicked] = useState<Set<ContentKey>>(new Set());
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFailed(false);
    schoolContent(orgId).then((d) => { setData(d); setPicked(new Set(d.assigned)); }).catch(() => setFailed(true));
  }, [orgId]);

  const dirty = !!data && (picked.size !== data.assigned.length || data.assigned.some((k) => !picked.has(k)));
  const toggle = (k: ContentKey) => setPicked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const save = async () => {
    setSaving(true);
    try {
      const d = await setSchoolContent(orgId, [...picked]);
      setData(d); setPicked(new Set(d.assigned));
      toast("Content access updated");
    } catch (e) { toast(errText(e), "error"); }
    finally { setSaving(false); }
  };

  return (
    <GlassPanel>
      <p className="text-cap font-extrabold uppercase tracking-[0.14em]" style={{ color: RAI.violet }}>Content access</p>
      <p className="mt-1 text-sm font-semibold" style={{ color: RAI.inkSoft }}>
        This school sees nothing until you assign it. Unassigned content stays locked for its students.
      </p>
      {failed && <div className="mt-3"><ErrorNote>Couldn't load this school's content.</ErrorNote></div>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {data?.catalog.map((c) => {
          const on = picked.has(c.key);
          return (
            <label key={c.key} className="flex cursor-pointer items-center gap-3 rounded-2xl border p-4"
              style={{ borderColor: on ? RAI.violet : RAI.line, background: "var(--rai-tile)" }}>
              <input type="checkbox" checked={on} onChange={() => toggle(c.key)} className="h-4 w-4" style={{ accentColor: RAI.violet }} />
              {on ? <BookOpen className="h-5 w-5" style={{ color: RAI.violet }} /> : <Lock className="h-5 w-5" style={{ color: RAI.inkSoft }} />}
              <span className="min-w-0 mr-auto font-extrabold" style={{ color: RAI.ink }}>{c.title}</span>
              <Pill tone={on ? "mint" : "amber"}>{on ? "Assigned" : "Locked"}</Pill>
            </label>
          );
        })}
      </div>
      <div className="mt-4 flex justify-end">
        <RaiButton size="sm" disabled={!dirty || saving} onClick={save}>{saving ? "Saving…" : "Save changes"}</RaiButton>
      </div>
    </GlassPanel>
  );
}
