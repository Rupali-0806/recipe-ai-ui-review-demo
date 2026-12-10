import { AlertTriangle, LineChart, ListChecks } from "lucide-react";
import { useEffect, useState } from "react";
import { getAnalytics, resolveStudentId, type AnalyticsResponse } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { AccuracyChart } from "@/components/charts/AccuracyChart";
import { EmptyState, ErrorNote, GlassPanel, PageHeader, RAI, SectionTitle } from "@/components/rai/ui";
import { PageTransition } from "@/components/ui/PageTransition";
import { Skeleton } from "@/components/ui/Skeleton";

export function StudentAnalytics() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    getAnalytics({ scope: "student", student_id: sid }).then(setData).catch(() => setFailed(true));
  }, [sid]);

  return (
    <PageTransition>
      <PageHeader title="Performance Insights" subtitle="Accuracy trend, weak topics, and a revision plan." />

      {failed && <div className="mb-5"><ErrorNote>We couldn't load your insights right now. Please try again in a moment.</ErrorNote></div>}

      <div className="grid gap-5 lg:grid-cols-3">
        <GlassPanel className="lg:col-span-2">
          <SectionTitle icon={LineChart} title="Accuracy (7 days)" />
          {!data && !failed ? (
            <Skeleton className="h-56 w-full" />
          ) : (data?.accuracy_series.length ?? 0) === 0 ? (
            <EmptyState icon={LineChart} title="No quiz results yet" text="Take a quiz and your accuracy trend shows up here." />
          ) : (
            <AccuracyChart data={data?.accuracy_series ?? []} />
          )}
        </GlassPanel>

        <GlassPanel delay={0.05}>
          <SectionTitle icon={AlertTriangle} title="Quests to revisit" />
          <ul className="space-y-2 text-sm">
            {(data?.weak_topics ?? (failed ? [] : ["Loading…"])).map((t) => (
              <li key={t} className="rounded-2xl px-3 py-2 font-semibold" style={{ background: RAI.amber, color: RAI.amberInk }}>
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs font-semibold" style={{ color: RAI.inkSoft }}>Engagement: {data?.engagement_minutes ?? "—"} min / week</p>
        </GlassPanel>
      </div>

      <GlassPanel className="mt-5" delay={0.1}>
        <SectionTitle icon={ListChecks} title="Suggested revision plan" />
        <ol className="list-decimal space-y-2 pl-5 text-sm" style={{ color: RAI.ink }}>
          {(data?.suggestions ?? []).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </GlassPanel>
    </PageTransition>
  );
}
