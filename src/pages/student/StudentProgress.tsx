// Full-page version of what used to be StudentRoadmap's right-hand
// "Your Progress" sidebar (StatsPanel) — same content (progress ring, stat
// cards, leaderboard), just given its own route/nav entry instead of eating
// a fixed-width strip of the path page. Needs its own fetch of lessons +
// subtopic progress + XP/streak, since totals here are global across every
// subject, not scoped to one.
import { Award, Crown, Flame, Map, Medal, Sparkles, Target, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import {
  getLeaderboard, getStudentProgress, getSubtopicProgress, listSubjectTopics, listSubjects, resolveStudentId,
  type LeaderboardResponse, type ProgressResponse, type SubtopicOut, type SubtopicProgressOut,
} from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { GlassPanel, PageHeader, RAI, SectionTitle } from "@/components/rai/ui";
import { PageTransition } from "@/components/ui/PageTransition";
import { ProgressRingCard, StatCardsGrid, type PathItem, type StatCardDef } from "@/components/roadmap/RoadmapPathNodes";
import { PageSkeleton } from "@/components/ui/Skeleton";

function flattenTopics(topics: SubtopicOut[], subtopicProgress: SubtopicProgressOut[]): PathItem[] {
  const completedIds = new Set(subtopicProgress.filter((p) => p.completed).map((p) => p.subtopic_id));
  const scoreMap = Object.fromEntries(subtopicProgress.map((p) => [p.subtopic_id, p.quiz_score ?? null]));
  return topics.map((st) => ({
    id: st.id,
    title: st.title,
    subject: "",
    href: `/student/subjects/${st.subject_id}/topics/${st.id}`,
    completed: completedIds.has(st.id),
    mastery: scoreMap[st.id] ?? null,
  }));
}

function useCountUp(target: number, delay = 300) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (target === 0) return;
    const steps = 45;
    const stepSize = target / steps;
    let current = 0;
    let iv: ReturnType<typeof setInterval>;
    const t = setTimeout(() => {
      iv = setInterval(() => {
        current = Math.min(current + stepSize, target);
        setVal(Math.round(current));
        if (current >= target) clearInterval(iv);
      }, 1100 / steps);
    }, delay);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [target, delay]);
  return val;
}

function LeaderboardCard({ studentId }: { studentId: string }) {
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);

  useEffect(() => {
    getLeaderboard(studentId).then(setBoard).catch(() => setBoard({ class_name: null, entries: [] }));
  }, [studentId]);

  if (board && board.entries.length === 0) return null;

  // Gold / silver / bronze, toned to the Rai amber family.
  const RANK_COLOR: Record<number, string> = { 1: "#d4a017", 2: "#8890B5", 3: RAI.peachInk };

  return (
    <GlassPanel delay={0.45}>
      <SectionTitle icon={Users} title="Leaderboard" subtitle={board?.class_name ?? "Your class"} />

      {!board ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-9 rounded-xl animate-pulse" style={{ background: "rgba(31,36,64,0.06)" }} />)}
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-64 overflow-y-auto">
          {board.entries.map((e) => (
            <li
              key={e.student_id}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"
              style={e.is_me ? { background: `${RAI.violet}14`, boxShadow: `inset 0 0 0 1px ${RAI.violet}40` } : undefined}
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                {e.rank <= 3 ? (
                  e.rank === 1 ? <Crown className="h-4 w-4" style={{ color: RANK_COLOR[1] }} aria-label="1st" />
                  : <Medal className="h-4 w-4" style={{ color: RANK_COLOR[e.rank] }} aria-label={e.rank === 2 ? "2nd" : "3rd"} />
                ) : (
                  <span className="text-xs font-bold" style={{ color: RAI.inkSoft }}>{e.rank}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-xs truncate ${e.is_me ? "font-extrabold" : "font-semibold"}`} style={{ color: e.is_me ? RAI.violet : RAI.ink }}>
                  {e.full_name}{e.is_me && " (you)"}
                </p>
              </div>
              <p className="text-xs font-bold shrink-0" style={{ color: RAI.inkSoft }}>{e.xp_total.toLocaleString()} XP</p>
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  );
}

export function StudentProgress() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const [topics, setTopics] = useState<SubtopicOut[]>([]);
  const [subtopicProgress, setSubtopicProgress] = useState<SubtopicProgressOut[]>([]);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([listSubjects(), getSubtopicProgress(sid)])
      .then(([subs, p]) => {
        setSubtopicProgress(p);
        return Promise.all(subs.map((s) => listSubjectTopics(s.id)));
      })
      .then((lists) => setTopics(lists ? lists.flat() : []))
      .catch(() => { setTopics([]); setSubtopicProgress([]); })
      .finally(() => setLoaded(true));
    getStudentProgress(sid).then(setProgress).catch(() => null);
  }, [sid]);

  const items = flattenTopics(topics, subtopicProgress);
  const totalCount = items.length;
  const completedCount = items.filter((i) => i.completed).length;
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const xp        = useCountUp(progress?.xp_total ?? 0, 400);
  const level     = useCountUp(progress?.level ?? 0, 500);
  const streak    = useCountUp(progress?.streak_days ?? 0, 450);
  const completed = useCountUp(completedCount, 550);

  const masteryValues = items.map((i) => i.mastery).filter((m): m is number => m !== null);
  const avgMastery = masteryValues.length
    ? Math.round(masteryValues.reduce((a, b) => a + b, 0) / masteryValues.length)
    : 0;
  const mastery = useCountUp(avgMastery, 600);

  const cards: StatCardDef[] = [
    { label: "Experience", value: xp.toLocaleString(),  icon: Trophy,   color: RAI.amberInk, bg: RAI.amber },
    { label: "Level",      value: level,                 icon: Sparkles, color: RAI.violet,   bg: `${RAI.violet}1c` },
    { label: "Streak",     value: `${streak}d`,          icon: Flame,    color: RAI.peachInk, bg: RAI.peach },
    { label: "Completed",  value: completed,             icon: Award,    color: RAI.mintInk,  bg: RAI.mint },
    { label: "Mastery",    value: `${mastery}%`,         icon: Target,   color: RAI.blushInk, bg: RAI.blush },
    { label: "Quests",     value: totalCount,            icon: Map,      color: RAI.blue,     bg: `${RAI.blue}1a` },
  ];

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto space-y-5">
        <PageHeader eyebrow="Your journey" title="Your Progress" subtitle="Updated live as you learn" />

        {!loaded ? (
          <PageSkeleton header={false} panels={1} rows={5} />
        ) : (
          <>
            <ProgressRingCard pct={pct} completedCount={completedCount} totalCount={items.length} />
            <StatCardsGrid cards={cards} />
          </>
        )}
        <LeaderboardCard studentId={sid} />
      </div>
    </PageTransition>
  );
}
