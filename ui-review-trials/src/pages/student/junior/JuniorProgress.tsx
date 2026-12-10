// "My progress" in the rebuilt looks: overall completion, experience, level,
// streak, completed, mastery and quests, plus the class leaderboard — as a
// trophy room with a podium. Quests are the CT lessons and AI Explorer
// experiments the student can see on the home page (home/useHomeData), so the
// two pages always agree; mastery is the average of their quiz scores.
import { motion } from "framer-motion";
import { Award, Crown, Flame, Map, Sparkles, Target, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { getLeaderboard, getStudentProgress, resolveStudentId, type LeaderboardResponse, type ProgressResponse } from "@/api/client";
import { getStudentProgressDetail } from "@/api/portal";
import { useHomeData } from "@/pages/student/home/useHomeData";
import { useAuth } from "@/context/AuthContext";
import { Icon3D, type Tone } from "@/ui/junior/Icon3D";
import { Ring } from "@/ui/junior/kit";
import { Rio } from "@/ui/junior/Rio";
import { useMiddle, useSenior } from "@/theme/UiTheme";
import { ScoreHistory } from "@/components/progress/ScoreHistory";
import { LoadError } from "@/components/ui/LoadError";

function useCountUp(target: number, delay = 300) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (target === 0) { setVal(0); return; }
    let raf = 0;
    const t = setTimeout(() => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / 1100);
        setVal(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [target, delay]);
  return val;
}

function Leaderboard({ studentId }: { studentId: string }) {
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  useEffect(() => { getLeaderboard(studentId).then(setBoard).catch(() => setBoard({ class_name: null, entries: [] })); }, [studentId]);
  if (board && board.entries.length === 0) return null;
  const top = board?.entries.slice(0, 3) ?? [];
  // Podium order: 2nd, 1st, 3rd.
  const podium = [top[1], top[0], top[2]];
  const heights = [96, 128, 76];
  const tones: Tone[] = ["sky", "sun", "coral"];

  return (
    <motion.section className="k-card p-5 sm:p-7" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} aria-labelledby="lb-title">
      <div className="mb-5 flex items-center gap-3">
        <Icon3D icon={Users} tone="primary" size={48} />
        <div>
          <h2 id="lb-title" className="font-kid text-2xl font-semibold text-k-ink">Leaderboard</h2>
          <p className="font-bold text-k-ink-soft">{board?.class_name ?? "Your class"}</p>
        </div>
      </div>
      {!board ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-2xl bg-k-surface-2" />)}</div>
      ) : (
        <>
          {top.length >= 2 && (
            <div className="mb-6 flex items-end justify-center gap-3 sm:gap-5">
              {podium.map((e, i) => e && (
                <div key={e.student_id} className="flex w-24 sm:w-32 flex-col items-center">
                  {i === 1 && <Crown className="mb-1 h-7 w-7 text-[#e0a100]" />}
                  <span className={`flex h-14 w-14 items-center justify-center rounded-full font-kid text-xl font-bold text-white ${e.is_me ? "ring-4 ring-k-primary" : ""}`}
                    style={{ background: `rgb(var(--k-${tones[i]}))`, boxShadow: `0 calc(4px * var(--k-lip)) 0 rgb(var(--k-${tones[i]}-lip))`, color: tones[i] === "sun" ? "#4a2e00" : undefined }}>
                    {e.full_name.slice(0, 1).toUpperCase()}
                  </span>
                  <p className="mt-2 w-full truncate text-center text-sm font-extrabold text-k-ink">{e.full_name.split(" ")[0]}{e.is_me && " (you)"}</p>
                  <p className="text-xs font-bold text-k-ink-soft">{e.xp_total.toLocaleString()} XP</p>
                  <motion.div className="mt-2 flex w-full items-start justify-center rounded-t-[18px] pt-2 font-kid text-3xl font-bold text-white"
                    style={{ background: `linear-gradient(180deg, rgb(var(--k-${tones[i]})), rgb(var(--k-${tones[i]}-lip)))` }}
                    initial={{ height: 0 }} animate={{ height: heights[i] }} transition={{ delay: 0.4 + i * 0.1, type: "spring", stiffness: 120, damping: 16 }}>
                    {[2, 1, 3][i]}
                  </motion.div>
                </div>
              ))}
            </div>
          )}
          <ul className="max-h-72 space-y-2 overflow-y-auto">
            {board.entries.map((e) => (
              <li key={e.student_id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${e.is_me ? "bg-k-primary-soft ring-2 ring-k-primary" : "bg-k-surface-2"}`}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-k-surface font-kid font-semibold text-k-ink">{e.rank}</span>
                <p className={`min-w-0 flex-1 truncate ${e.is_me ? "font-extrabold text-k-primary-ink" : "font-bold text-k-ink"}`}>{e.full_name}{e.is_me && " (you)"}</p>
                <p className="shrink-0 font-kid font-semibold text-k-ink-soft">{e.xp_total.toLocaleString()} XP</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </motion.section>
  );
}

export function JuniorProgress() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const senior = useSenior();
  const middle = useMiddle();
  const home = useHomeData();
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [quizAverage, setQuizAverage] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const load = () => {
    setFailed(false);
    return Promise.all([
      getStudentProgress(sid).then(setProgress).catch(() => setFailed(true)),
      getStudentProgressDetail(sid).then((d) => setQuizAverage(d.quiz_average)).catch(() => null),
    ]);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [sid]);

  const total = home.total;
  const completedCount = home.done;
  const loaded = total > 0;
  const pct = total ? Math.round((completedCount / total) * 100) : 0;
  const avgMastery = quizAverage === null ? 0 : Math.round(quizAverage);

  const xp = useCountUp(progress?.xp_total ?? 0, 400);
  const level = useCountUp(progress?.level ?? 0, 500);
  const streak = useCountUp(progress?.streak_days ?? 0, 450);
  const completed = useCountUp(completedCount, 550);
  const mastery = useCountUp(avgMastery, 600);

  const cards: { label: string; value: string | number; icon: typeof Trophy; tone: Tone }[] = [
    { label: "Experience", value: xp.toLocaleString(), icon: Trophy, tone: "sun" },
    { label: "Level", value: level, icon: Sparkles, tone: "primary" },
    { label: "Day streak", value: streak, icon: Flame, tone: "coral" },
    { label: "Completed", value: completed, icon: Award, tone: "mint" },
    { label: "Mastery", value: quizAverage === null ? "—" : `${mastery}%`, icon: Target, tone: "sky" },
    { label: "Quests", value: total, icon: Map, tone: "teal" },
  ];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {failed && <LoadError what="your progress" onRetry={load} compact />}
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="k-card k-hero relative flex flex-wrap items-center gap-6 overflow-hidden p-6 sm:p-8" style={{ ["--s-glow" as string]: "var(--k-mint)" }}>
        <span aria-hidden="true" className="absolute -left-20 -bottom-24 h-64 w-64 rounded-full bg-k-mint-soft" />
        <div className="relative">
          <Ring value={loaded ? completedCount : 0} max={Math.max(1, total)} size={150} stroke={16} color="var(--k-mint)">
            <span className="text-center"><span className="block font-kid text-4xl font-bold text-k-ink">{pct}%</span><span className="text-xs font-extrabold text-k-ink-soft">complete</span></span>
          </Ring>
        </div>
        <div className="relative min-w-0 flex-1">
          <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-k-primary-ink">Your journey</p>
          <h1 className="font-kid text-4xl font-bold leading-tight text-k-ink">My progress</h1>
          <p className="mt-2 text-lg font-bold text-k-ink-soft">{completedCount} of {total} quests finished · updated live as you learn</p>
        </div>
        <div className="relative -my-6 hidden md:block"><Rio mood={pct >= 50 ? "cheer" : "idle"} size={senior ? 140 : middle ? 155 : 170} dark={senior || undefined} /></div>
      </motion.section>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {cards.map((c, i) => (
          <motion.div key={c.label} className="k-card k-tile flex items-center gap-4 p-4 sm:p-5"
            initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.08 + i * 0.05 }}>
            <Icon3D icon={c.icon} tone={c.tone} size={56} className="k-tile-art" />
            <div className="min-w-0">
              <p className="font-kid text-3xl font-bold leading-none tabular-nums text-k-ink">{c.value}</p>
              <p className="mt-1 text-sm font-extrabold text-k-ink-soft">{c.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <ScoreHistory studentId={sid} />

      <Leaderboard studentId={sid} />
    </div>
  );
}
