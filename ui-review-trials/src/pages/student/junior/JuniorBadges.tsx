// "My badges" in the junior look: the same badges, tiers and rules as
// StudentBadges — badges are earned by learning, claimed for XP, and a tier
// unlocks once every badge in the tier before it is claimed — shown as a
// trophy room: tier tabs, 3D medals, a celebration with Rio when one is
// claimed, and the class ranked by badges.
import { AnimatePresence, motion } from "framer-motion";
import {
  Award, BookOpen, Brain, Calendar, Check, Code2, Compass, Cpu, Crown, Flame, FlaskConical, Gem, GraduationCap, ListChecks,
  Loader2, Lock, Medal, MessageCircleQuestion, Rocket, Settings2, Sparkles, Star, Target, Trophy, Wand2, Zap, type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { claimBadge, getLeaderboard, getStudentBadges, resolveStudentId, type Badge, type LeaderboardEntry } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { fireQuizConfetti } from "@/components/ui/ConfettiBurst";
import { LoadError } from "@/components/ui/LoadError";
import { Icon3D, type Tone } from "@/ui/junior/Icon3D";
import { Ring } from "@/ui/junior/kit";
import { Rio } from "@/ui/junior/Rio";
import { useMiddle, useSenior } from "@/theme/UiTheme";

export const BADGE_ICONS: Record<string, LucideIcon> = {
  "code-2": Code2, cpu: Cpu, trophy: Trophy, flame: Flame, target: Target, rocket: Rocket, brain: Brain, "settings-2": Settings2,
  calendar: Calendar, "graduation-cap": GraduationCap, sparkles: Sparkles, gem: Gem, "wand-2": Wand2, "book-open": BookOpen,
  crown: Crown, star: Star, medal: Medal, "message-circle-question": MessageCircleQuestion, "flask-conical": FlaskConical,
  "list-checks": ListChecks, zap: Zap, compass: Compass, award: Award,
};
const TIER_NAMES: Record<number, string> = { 1: "Getting Started", 2: "Building Momentum", 3: "Rising Star", 4: "Expert", 5: "Legendary" };
const TIER_TONE: Record<number, Tone> = { 1: "primary", 2: "sky", 3: "mint", 4: "sun", 5: "coral" };
const toneOf = (t: number): Tone => TIER_TONE[t] ?? "primary";

function BadgeCard({ badge, studentId, onClaimed, index }: { badge: Badge; studentId: string; onClaimed: (b: Badge, xp: number) => void; index: number }) {
  const [claiming, setClaiming] = useState(false);
  const Icon = BADGE_ICONS[badge.icon ?? ""] ?? Trophy;
  const locked = !badge.earned && !badge.claimed;
  const ready = badge.earned && !badge.claimed;
  const t = toneOf(badge.tier);

  const claim = async () => {
    if (!ready || claiming) return;
    setClaiming(true);
    try { const r = await claimBadge(studentId, badge.code); onClaimed(r.badge, r.xp_awarded); } finally { setClaiming(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: index * 0.05, type: "spring", stiffness: 240, damping: 20 }}
      className={`k-card relative flex flex-col items-center gap-3 p-5 text-center ${ready ? "ring-4" : ""}`}
      style={ready ? { ["--tw-ring-color" as string]: `rgb(var(--k-${t}) / 0.45)` } : undefined}>
      <div className="relative">
        {ready && (
          <motion.span aria-hidden="true" className="absolute -inset-2 rounded-full"
            style={{ background: `conic-gradient(from 0deg, rgb(var(--k-${t})), rgb(var(--k-sun)), rgb(var(--k-${t})))` }}
            animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} />
        )}
        {locked
          ? <span className="relative flex h-[76px] w-[76px] items-center justify-center rounded-full bg-k-surface-3"><Lock className="h-8 w-8 text-k-ink-faint" /></span>
          : <Icon3D icon={Icon} tone={t} size={76} round className="relative" />}
        {badge.claimed && (
          <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-k-mint text-white ring-4 ring-[rgb(var(--k-surface))]">
            <Check className="h-4 w-4" strokeWidth={3.2} />
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className={`font-kid text-lg font-semibold leading-tight ${locked ? "text-k-ink-soft" : "text-k-ink"}`}>{badge.name}</p>
        {badge.description && <p className="mt-1 text-sm font-semibold leading-snug text-k-ink-soft line-clamp-3">{badge.description}</p>}
      </div>
      <div className="mt-auto">
        {ready ? (
          <button type="button" onClick={claim} disabled={claiming} className="k-btn k-btn-sm k-btn-sun" aria-label={`Claim ${badge.name} (+${badge.xp_reward} XP)`}>
            {claiming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Claim +{badge.xp_reward} XP
          </button>
        ) : badge.claimed ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-k-mint-soft px-3 py-1.5 text-sm font-extrabold text-k-mint-ink"><Check className="h-4 w-4" strokeWidth={3} /> Claimed</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-k-surface-2 px-3 py-1.5 text-sm font-extrabold text-k-ink-faint"><Lock className="h-3.5 w-3.5" /> Keep learning</span>
        )}
      </div>
    </motion.div>
  );
}

function ClaimCelebration({ badge, xp, tierJustCompleted, onClose }: { badge: Badge; xp: number; tierJustCompleted: boolean; onClose: () => void }) {
  const Icon = BADGE_ICONS[badge.icon ?? ""] ?? Trophy;
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-[100] flex items-center justify-center px-4" style={{ background: "rgb(10 10 40 / 0.45)", backdropFilter: "blur(6px)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={`Badge unlocked: ${badge.name}`} onClick={(e) => e.stopPropagation()}
        className="k-card relative w-full max-w-md overflow-hidden p-7 text-center" style={{ boxShadow: "var(--k-pop-shadow)" }}
        initial={{ scale: 0.7, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.85, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-44 bg-k-sun-soft" style={{ maskImage: "linear-gradient(#000, transparent)", WebkitMaskImage: "linear-gradient(#000, transparent)" }} />
        <div className="relative flex items-end justify-center gap-2">
          <Rio mood="cheer" size={150} />
          <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 12 }} className="mb-6">
            <Icon3D icon={Icon} tone={toneOf(badge.tier)} size={96} round />
          </motion.div>
        </div>
        <p className="relative text-sm font-extrabold uppercase tracking-[0.2em] text-k-primary-ink">Badge unlocked</p>
        <h2 className="relative mt-1 font-kid text-3xl font-bold text-k-ink">{badge.name}</h2>
        {badge.description && <p className="relative mt-2 font-semibold text-k-ink-soft">{badge.description}</p>}
        <motion.span className="relative mt-4 inline-flex items-center gap-2 rounded-full bg-k-sun px-5 py-2 font-kid text-lg font-semibold text-[#4a2e00]" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-sun-lip))" }}
          initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.45, type: "spring" }}>
          <Sparkles className="h-5 w-5" /> +{xp} XP
        </motion.span>
        {tierJustCompleted && (
          <motion.div className="relative mt-4 rounded-[20px] bg-k-mint-soft px-4 py-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <p className="font-kid text-lg font-semibold text-k-mint-ink">Tier {badge.tier} complete!</p>
            <p className="text-sm font-bold text-k-mint-ink">The next tier just unlocked.</p>
          </motion.div>
        )}
        <button type="button" onClick={onClose} className="k-btn k-btn-lg relative mt-6 w-full" autoFocus>Awesome!</button>
      </motion.div>
    </motion.div>
  );
}

function BadgeBoard({ studentId }: { studentId: string }) {
  const [board, setBoard] = useState<LeaderboardEntry[] | null>(null);
  const [cls, setCls] = useState<string | null>(null);
  useEffect(() => {
    getLeaderboard(studentId).then((r) => { setCls(r.class_name); setBoard([...r.entries].sort((a, b) => b.badges_claimed - a.badges_claimed || b.xp_total - a.xp_total)); })
      .catch(() => setBoard([]));
  }, [studentId]);
  if (board && board.length === 0) return null;
  const medal: Tone[] = ["sun", "sky", "coral"];
  return (
    <section className="k-card p-5 sm:p-6" aria-labelledby="bb-title">
      <div className="mb-4 flex items-center gap-3">
        <Icon3D icon={Medal} tone="sun" size={46} />
        <div>
          <h2 id="bb-title" className="font-kid text-xl font-semibold text-k-ink">Badge leaderboard</h2>
          <p className="text-sm font-bold text-k-ink-soft">{cls ?? "Your class"} · ranked by badges claimed</p>
        </div>
      </div>
      {!board ? (
        <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-2xl bg-k-surface-2" />)}</div>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-2">
          {board.slice(0, 10).map((e, i) => (
            <li key={e.student_id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${e.is_me ? "bg-k-primary-soft ring-2 ring-k-primary" : "bg-k-surface-2"}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-kid font-semibold"
                style={i < 3 ? { background: `rgb(var(--k-${medal[i]}))`, color: medal[i] === "sun" ? "#4a2e00" : "#fff" } : { background: "rgb(var(--k-surface))", color: "rgb(var(--k-ink))" }}>
                {i === 0 ? <Crown className="h-4 w-4" /> : i + 1}
              </span>
              <p className={`min-w-0 flex-1 truncate ${e.is_me ? "font-extrabold text-k-primary-ink" : "font-bold text-k-ink"}`}>{e.full_name}{e.is_me && " (you)"}</p>
              <span className="inline-flex shrink-0 items-center gap-1 font-kid font-semibold text-k-ink-soft"><Trophy className="h-4 w-4 text-[#e0a100]" /> {e.badges_claimed}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function JuniorBadges() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const senior = useSenior();
  const middle = useMiddle();
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [celebrate, setCelebrate] = useState<{ badge: Badge; xp: number; tierJustCompleted: boolean } | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);

  const loadBadges = () => { setFailed(false); return getStudentBadges(sid).then(setBadges).catch(() => setFailed(true)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadBadges(); }, [sid]);

  const onClaimed = (badge: Badge, xp: number) => {
    setBadges((prev) => {
      const next = prev?.map((b) => (b.code === badge.code ? badge : b)) ?? prev;
      const tierBadges = next?.filter((b) => b.tier === badge.tier) ?? [];
      setCelebrate({ badge, xp, tierJustCompleted: tierBadges.length > 0 && tierBadges.every((b) => b.claimed) });
      return next;
    });
    fireQuizConfetti();
  };

  const claimed = badges?.filter((b) => b.claimed).length ?? 0;
  const total = badges?.length ?? 0;
  const tiers = Array.from(new Set(badges?.map((b) => b.tier) ?? [])).sort((a, b) => a - b);
  const tierDone = (t: number) => (badges?.filter((b) => b.tier === t) ?? []).every((b) => b.claimed);
  const current = tiers.find((t) => !tierDone(t)) ?? tiers[tiers.length - 1] ?? 1;
  const shown = viewing ?? current;
  const shownBadges = badges?.filter((b) => b.tier === shown) ?? [];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="k-card k-hero relative flex flex-wrap items-center gap-6 overflow-hidden p-6 sm:p-8" style={{ ["--s-glow" as string]: "var(--k-sun)" }}>
        <span aria-hidden="true" className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-k-sun-soft" />
        <Ring value={claimed} max={Math.max(1, total)} size={130} stroke={14} color="var(--k-sun)">
          <span className="text-center"><span className="block font-kid text-3xl font-bold text-k-ink">{claimed}<span className="text-k-ink-faint">/{total}</span></span><span className="text-xs font-extrabold text-k-ink-soft">claimed</span></span>
        </Ring>
        <div className="relative min-w-0 flex-1">
          <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-k-primary-ink">Trophy room</p>
          <h1 className="font-kid text-4xl font-bold leading-tight text-k-ink">My badges</h1>
          <p className="mt-2 max-w-md text-lg font-bold text-k-ink-soft">Earn badges named after legendary mathematicians and scientists, one tier at a time.</p>
        </div>
        <div className="relative -my-6 hidden md:block"><Rio mood="idle" size={senior ? 140 : middle ? 150 : 160} dark={senior || undefined} /></div>
      </motion.section>

      {failed && !badges && <LoadError what="your badges" onRetry={loadBadges} compact />}

      {!badges && !failed && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-60 animate-pulse rounded-[28px] bg-k-surface/70" />)}</div>
      )}

      {badges && tiers.length > 0 && (
        <section aria-label="Badge tiers">
          <div className="k-glass mb-5 flex gap-2 overflow-x-auto rounded-[26px] p-2" role="tablist" aria-label="Tiers">
            {tiers.map((t) => {
              const done = tierDone(t);
              const open = t <= current;
              const on = t === shown;
              const tone = toneOf(t);
              return (
                <button key={t} type="button" role="tab" aria-selected={on} disabled={!open} onClick={() => setViewing(t === current ? null : t)}
                  title={open ? undefined : "Claim every badge in the tier before this to unlock"}
                  className={`flex min-w-[150px] flex-1 items-center gap-3 rounded-[20px] px-3 py-2.5 text-left transition-all disabled:cursor-not-allowed ${on ? "bg-k-surface" : "hover:bg-k-surface/60"}`}
                  style={on ? { boxShadow: `0 calc(4px * var(--k-lip)) 0 rgb(var(--k-${tone}-lip))`, outline: `2px solid rgb(var(--k-${tone}))` } : undefined}>
                  {open ? <Icon3D icon={done ? Check : Star} tone={done ? "mint" : tone} size={40} round />
                    : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-k-surface-3"><Lock className="h-4 w-4 text-k-ink-faint" /></span>}
                  <span className="min-w-0">
                    <span className={`block text-xs font-extrabold uppercase tracking-wider ${open ? "text-k-ink-soft" : "text-k-ink-faint"}`}>Tier {t}</span>
                    <span className={`block truncate font-kid font-semibold ${open ? "text-k-ink" : "text-k-ink-faint"}`}>{TIER_NAMES[t] ?? ""}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={shown} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {shownBadges.map((b, i) => <BadgeCard key={b.code} badge={b} studentId={sid} onClaimed={onClaimed} index={i} />)}
            </motion.div>
          </AnimatePresence>
          {shown !== current && (
            <div className="mt-4 text-center"><button type="button" onClick={() => setViewing(null)} className="k-btn k-btn-ghost k-btn-sm">Back to your active tier</button></div>
          )}
        </section>
      )}

      <BadgeBoard studentId={sid} />

      <AnimatePresence>
        {celebrate && <ClaimCelebration {...celebrate} onClose={() => setCelebrate(null)} />}
      </AnimatePresence>
    </div>
  );
}
