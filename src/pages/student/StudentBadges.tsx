import { AnimatePresence, motion } from "framer-motion";
import {
  Award, BookOpen, Brain, Calendar, CheckCircle2, Compass, Cpu, Crown, Flame, FlaskConical, Gem,
  GraduationCap, ListChecks, Loader2, Lock, Medal, MessageCircleQuestion, Rocket, Settings2, Sparkles,
  Star, Target, Trophy, Wand2, Zap, Code2 as Code2Icon, type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { claimBadge, getLeaderboard, getStudentBadges, resolveStudentId, type Badge, type LeaderboardEntry } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { ErrorNote, GlassPanel, PageHeader, RAI, RaiButton, SectionTitle, glass } from "@/components/rai/ui";
import { PageTransition } from "@/components/ui/PageTransition";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { fireQuizConfetti } from "@/components/ui/ConfettiBurst";

// Drives a numeric SVG radius below (can't be expressed as a Tailwind
// class), so this stays JS — but the threshold matches Tailwind's own `sm`
// breakpoint (640px) for consistency with the rest of the app, and
// matchMedia avoids re-rendering on every resize pixel the way a raw
// `resize` listener would.
function useIsCompact() {
  const query = "(max-width: 639px)";
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setCompact(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return compact;
}

const SPARKLES = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  angle: (360 / 10) * i,
  dist: 0.7 + (i % 3) * 0.12,
  delay: (i * 0.35) % 3,
  dur: 2.4 + (i % 4) * 0.5,
}));

const ICONS: Record<string, LucideIcon> = {
  "code-2": Code2Icon,
  cpu: Cpu,
  trophy: Trophy,
  flame: Flame,
  target: Target,
  rocket: Rocket,
  brain: Brain,
  "settings-2": Settings2,
  calendar: Calendar,
  "graduation-cap": GraduationCap,
  sparkles: Sparkles,
  gem: Gem,
  "wand-2": Wand2,
  "book-open": BookOpen,
  crown: Crown,
  star: Star,
  medal: Medal,
  "message-circle-question": MessageCircleQuestion,
  "flask-conical": FlaskConical,
  "list-checks": ListChecks,
  zap: Zap,
  compass: Compass,
  award: Award,
};

const TIER_NAMES: Record<number, string> = {
  1: "Getting Started",
  2: "Building Momentum",
  3: "Rising Star",
  4: "Expert",
  5: "Legendary",
};

// Each tier wears one of the Rai accents / status inks.
const TIER_COLORS: Record<number, string> = {
  1: RAI.navy,
  2: RAI.blue,
  3: RAI.mintInk,
  4: RAI.amberInk,
  5: RAI.blushInk,
};

// The wheel has a fixed pixel footprint (its SVG-ish polar layout needs real
// radii), so on very narrow phones it's scaled down to fit instead of
// pushing the page into horizontal scroll.
function FitWidth({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setScale(Math.min(1, el.clientWidth / width));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className="w-full flex justify-center" style={{ height: height * scale }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top center", flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function polarPosition(index: number, count: number, radius: number) {
  const angle = (360 / count) * index - 90;
  const rad = (angle * Math.PI) / 180;
  return { x: radius * Math.cos(rad), y: radius * Math.sin(rad) };
}

// ── One badge node on the wheel's rim ──────────────────────────────────────────

function BadgeNode({
  badge, studentId, onClaimed, delay, color,
}: {
  badge: Badge;
  studentId: string;
  onClaimed: (b: Badge, xp: number) => void;
  delay: number;
  color: string;
}) {
  const [claiming, setClaiming] = useState(false);
  const Icon = ICONS[badge.icon ?? ""] ?? Trophy;
  const locked = !badge.earned;
  const unclaimed = badge.earned && !badge.claimed;

  const handleClaim = async () => {
    if (!unclaimed || claiming) return;
    setClaiming(true);
    try {
      const res = await claimBadge(studentId, badge.code);
      onClaimed(res.badge, res.xp_awarded);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <motion.div
      className="flex flex-col items-center gap-1.5 w-24"
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 260, damping: 18 }}
      title={badge.description ?? undefined}
    >
      <button
        type="button"
        onClick={handleClaim}
        disabled={!unclaimed || claiming}
        aria-label={unclaimed ? `Claim ${badge.name} (+${badge.xp_reward} XP)` : `${badge.name}${locked ? " (locked)" : " (claimed)"}`}
        className="relative w-16 h-16 shrink-0 disabled:cursor-default"
      >
        {unclaimed && (
          <motion.div
            className="absolute -inset-1 rounded-full"
            style={{ background: `conic-gradient(from 0deg, ${color}, #fff, ${color})` }}
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
        )}
        <motion.div
          className={`absolute inset-0 rounded-full flex items-center justify-center ${locked ? "" : "border-2"}`}
          style={{
            background: locked ? "rgba(31,36,64,0.07)" : color,
            borderColor: locked ? "transparent" : RAI.ink,
            boxShadow: locked ? "none" : `0 4px 0 0 ${RAI.ink}`,
          }}
          whileHover={!locked ? { scale: 1.06, y: -2, boxShadow: `0 6px 0 0 ${RAI.ink}` } : undefined}
          whileTap={unclaimed ? { scale: 0.96, y: 2, boxShadow: `0 1px 0 0 ${RAI.ink}` } : undefined}
        >
          {locked ? (
            <Lock className="w-6 h-6" style={{ color: RAI.inkFaint }} />
          ) : claiming ? (
            <Loader2 className="w-6 h-6 text-white animate-spin" />
          ) : (
            <Icon className="w-7 h-7 text-white" />
          )}
        </motion.div>
        {badge.claimed && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center shadow" style={{ background: RAI.mintInk }}>
            <CheckCircle2 className="w-3 h-3 text-white" />
          </div>
        )}
      </button>
      <p className="text-[11px] font-bold text-center leading-tight" style={{ color: locked ? RAI.inkSoft : RAI.ink }}>
        {badge.name}
      </p>
      {unclaimed && <span className="text-[9px] font-extrabold" style={{ color: RAI.blue }}>+{badge.xp_reward} XP</span>}
    </motion.div>
  );
}

// ── The wheel for one tier ─────────────────────────────────────────────────────

function BadgeWheel({
  tier, badges, studentId, onClaimed,
}: {
  tier: number;
  badges: Badge[];
  studentId: string;
  onClaimed: (b: Badge, xp: number) => void;
}) {
  const compact = useIsCompact();
  const radius = compact ? 140 : 205;
  const claimedCount = badges.filter((b) => b.claimed).length;
  const color = TIER_COLORS[tier] ?? RAI.navy;
  const complete = claimedCount === badges.length;

  const size = radius * 2 + 140;

  return (
    <FitWidth width={size} height={size}>
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      {/* Decorative slowly-rotating ring */}
      <motion.div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background: `conic-gradient(from 0deg, ${color} 0deg, transparent 50deg, ${color} 100deg, transparent 150deg, ${color} 200deg, transparent 250deg, ${color} 300deg, transparent 350deg)`,
          opacity: 0.22,
          filter: "blur(3px)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
      />
      <motion.div
        className="absolute rounded-full pointer-events-none border-2"
        style={{ inset: 30, borderColor: `${color}30` }}
        animate={{ rotate: -360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
      />

      {/* Floating sparkles drifting around the rim */}
      {SPARKLES.map((s) => {
        const rad = (s.angle * Math.PI) / 180;
        const d = radius * s.dist;
        return (
          <motion.div
            key={s.id}
            className="absolute pointer-events-none"
            style={{ left: `calc(50% + ${d * Math.cos(rad)}px)`, top: `calc(50% + ${d * Math.sin(rad)}px)` }}
            animate={{ opacity: [0, 0.9, 0], scale: [0.4, 1, 0.4] }}
            transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
          >
            <Sparkles className="w-3 h-3" style={{ color }} />
          </motion.div>
        );
      })}

      {/* Center hub */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          className="w-32 h-32 rounded-full flex flex-col items-center justify-center text-center relative border-2"
          style={{ background: color, borderColor: RAI.ink, boxShadow: `0 5px 0 0 ${RAI.ink}` }}
          animate={complete ? { scale: [1, 1.06, 1] } : {}}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          <p className="text-[9px] font-extrabold uppercase tracking-widest text-white/70">Tier {tier}</p>
          <p className="text-2xl font-extrabold text-white leading-tight">{claimedCount}/{badges.length}</p>
          <p className="text-[9px] text-white/60 px-2 leading-tight">{TIER_NAMES[tier] ?? ""}</p>
        </motion.div>
      </div>

      {/* Badge nodes — placed inward from the decorative outer rings */}
      {badges.map((b, i) => {
        const { x, y } = polarPosition(i, badges.length, radius * 0.72);
        return (
          <div
            key={b.code}
            className="absolute"
            style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)`, transform: "translate(-50%,-50%)" }}
          >
            <BadgeNode badge={b} studentId={studentId} onClaimed={onClaimed} delay={i * 0.08} color={color} />
          </div>
        );
      })}
    </div>
    </FitWidth>
  );
}

// ── Compact strips for completed / locked tiers ────────────────────────────────

function CompletedTierStrip({ tier, badges, onClick }: { tier: number; badges: Badge[]; onClick: () => void }) {
  const c = TIER_COLORS[tier] ?? RAI.navy;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className="w-full flex items-center gap-3 rounded-3xl px-4 sm:px-5 py-3 mb-3 text-left border transition-transform hover:-translate-y-0.5"
      style={{ ...glass, boxShadow: `inset 4px 0 0 0 ${c}` }}
      title="Click to view this tier's badges again"
    >
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: c }}>
        <CheckCircle2 className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-extrabold" style={{ color: RAI.ink }}>Tier {tier} — {TIER_NAMES[tier] ?? ""}</p>
        <p className="text-[11px] font-semibold" style={{ color: RAI.inkSoft }}>All {badges.length} badges claimed — tap to view</p>
      </div>
      <div className="hidden sm:flex -space-x-2 shrink-0">
        {badges.map((b) => {
          const Icon = ICONS[b.icon ?? ""] ?? Trophy;
          return (
            <div key={b.code} className="w-7 h-7 rounded-full flex items-center justify-center border-2 border-white"
              style={{ background: c }}>
              <Icon className="w-3.5 h-3.5 text-white" />
            </div>
          );
        })}
      </div>
    </motion.button>
  );
}

function LockedTierTeaser({ tier }: { tier: number }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl px-4 sm:px-5 py-4 border-2 border-dashed"
      style={{ background: "rgba(255,255,255,0.35)", borderColor: "rgba(31,36,64,0.14)" }}>
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(31,36,64,0.06)" }}>
        <Lock className="w-4 h-4" style={{ color: RAI.inkFaint }} />
      </div>
      <div>
        <p className="text-xs font-extrabold" style={{ color: RAI.inkSoft }}>Tier {tier} — {TIER_NAMES[tier] ?? ""}</p>
        <p className="text-[11px]" style={{ color: RAI.inkSoft }}>Claim every badge in the tier before this to unlock</p>
      </div>
    </div>
  );
}

// ── Claim celebration overlay ───────────────────────────────────────────────────

function ClaimOverlay({
  badge, xp, tierJustCompleted, onClose,
}: {
  badge: Badge;
  xp: number;
  tierJustCompleted: boolean;
  onClose: () => void;
}) {
  const Icon = ICONS[badge.icon ?? ""] ?? Trophy;
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center px-4"
      style={{ background: "rgba(31,36,64,0.32)", backdropFilter: "blur(4px)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog" aria-modal="true" aria-label={`Badge unlocked: ${badge.name}`}
        className="relative rounded-[28px] border p-8 sm:p-10 text-center max-w-sm w-full"
        style={{ background: "rgba(255,255,255,0.94)", borderColor: "rgba(255,255,255,0.9)", backdropFilter: "blur(22px)", boxShadow: "0 30px 80px -20px rgba(35,40,80,0.5)" }}
        initial={{ scale: 0.7, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.85, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        onClick={(e) => e.stopPropagation()}
      >
        <motion.div
          className="mx-auto mb-6 w-28 h-28 relative"
          initial={{ rotate: -20, scale: 0 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 200, damping: 12 }}
        >
          <motion.div className="absolute inset-0 rounded-full"
            style={{ background: "conic-gradient(from 0deg, #fbbf24, #f59e0b, #fbbf24)" }}
            animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} />
          <div className="absolute inset-1.5 rounded-full flex items-center justify-center"
            style={{ background: RAI.gradientViolet }}>
            <Icon className="w-14 h-14 text-white" />
          </div>
        </motion.div>

        <motion.p className="text-[10px] font-extrabold uppercase tracking-[0.25em] mb-2" style={{ color: RAI.violet }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
          Badge Unlocked
        </motion.p>
        <motion.h2 className="font-display text-2xl font-extrabold mb-2" style={{ color: RAI.ink }}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          {badge.name}
        </motion.h2>
        <motion.p className="text-sm mb-6" style={{ color: RAI.inkSoft }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
          {badge.description}
        </motion.p>
        <motion.div className="inline-flex items-center gap-2 px-5 py-2 rounded-full mb-4"
          style={{ background: RAI.amber, color: RAI.amberInk }}
          initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.55, type: "spring" }}>
          <Sparkles className="w-4 h-4" />
          <span className="text-sm font-extrabold">+{xp} XP</span>
        </motion.div>

        {tierJustCompleted && (
          <motion.div
            className="mb-6 px-4 py-3 rounded-2xl"
            style={{ background: RAI.mint }}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
          >
            <p className="text-sm font-extrabold" style={{ color: RAI.mintInk }}>🎉 Tier {badge.tier} Complete!</p>
            <p className="text-xs mt-0.5 font-semibold" style={{ color: RAI.mintInk }}>The next tier's wheel just unlocked.</p>
          </motion.div>
        )}

        <RaiButton size="lg" onClick={onClose} className="w-full">
          Awesome!
        </RaiButton>
      </motion.div>
    </motion.div>
  );
}

// ── Badge leaderboard — ranked by badges claimed, not XP ────────────────────────

function BadgeLeaderboard({ studentId }: { studentId: string }) {
  const [board, setBoard] = useState<LeaderboardEntry[] | null>(null);
  const [className, setClassName] = useState<string | null>(null);

  useEffect(() => {
    getLeaderboard(studentId)
      .then((res) => {
        setClassName(res.class_name);
        const sorted = [...res.entries].sort((a, b) => b.badges_claimed - a.badges_claimed || b.xp_total - a.xp_total);
        setBoard(sorted);
      })
      .catch(() => setBoard([]));
  }, [studentId]);

  if (board && board.length === 0) return null;

  // Gold / silver / bronze, toned to the Rai amber family.
  const RANK_COLOR: Record<number, string> = { 0: "#d4a017", 1: "#8890B5", 2: RAI.peachInk };

  return (
    <GlassPanel className="mb-6">
      <SectionTitle icon={Medal} title="Badge Leaderboard" subtitle={`${className ?? "Your class"} — ranked by badges claimed`} />

      {!board ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-11 rounded-xl animate-pulse" style={{ background: "rgba(31,36,64,0.06)" }} />)}
        </div>
      ) : (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {board.slice(0, 10).map((e, i) => (
            <div
              key={e.student_id}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2"
              style={e.is_me ? { background: `${RAI.violet}14`, boxShadow: `inset 0 0 0 1px ${RAI.violet}40` } : undefined}
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                {i < 3 ? (
                  i === 0 ? <Crown className="h-4 w-4" style={{ color: RANK_COLOR[0] }} aria-label="1st" />
                  : <Medal className="h-4 w-4" style={{ color: RANK_COLOR[i] }} aria-label={i === 1 ? "2nd" : "3rd"} />
                ) : (
                  <span className="text-xs font-bold" style={{ color: RAI.inkSoft }}>{i + 1}</span>
                )}
              </div>
              <p className={`text-xs flex-1 min-w-0 truncate ${e.is_me ? "font-extrabold" : "font-semibold"}`} style={{ color: e.is_me ? RAI.violet : RAI.ink }}>
                {e.full_name}{e.is_me && " (you)"}
              </p>
              <span className="flex items-center gap-1 text-xs font-bold shrink-0" style={{ color: RAI.inkSoft }}>
                <Trophy className="h-3 w-3" style={{ color: RAI.amberInk }} /> {e.badges_claimed}
              </span>
            </div>
          ))}
        </div>
      )}
    </GlassPanel>
  );
}

// ── Main page ───────────────────────────────────────────────────────────────────

export function StudentBadges() {
  const { user } = useAuth();
  const sid = resolveStudentId(user);
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [celebrate, setCelebrate] = useState<{ badge: Badge; xp: number; tierJustCompleted: boolean } | null>(null);
  const [viewingTier, setViewingTier] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () => { getStudentBadges(sid).then(setBadges).catch(() => setFailed(true)); };
  useEffect(load, [sid]);

  const handleClaimed = (badge: Badge, xp: number) => {
    setBadges((prev) => {
      const next = prev?.map((b) => (b.code === badge.code ? badge : b)) ?? prev;
      const tierBadges = next?.filter((b) => b.tier === badge.tier) ?? [];
      const tierJustCompleted = tierBadges.length > 0 && tierBadges.every((b) => b.claimed);
      setCelebrate({ badge, xp, tierJustCompleted });
      return next;
    });
    fireQuizConfetti();
  };

  const claimedCount = badges?.filter((b) => b.claimed).length ?? 0;
  const total = badges?.length ?? 0;

  const tiers = Array.from(new Set(badges?.map((b) => b.tier) ?? [])).sort((a, b) => a - b);
  const tierComplete = (t: number) => (badges?.filter((b) => b.tier === t) ?? []).every((b) => b.claimed);
  const firstIncomplete = tiers.find((t) => !tierComplete(t));
  const currentTier = firstIncomplete ?? tiers[tiers.length - 1] ?? 1;

  return (
    <PageTransition>
      <PageHeader title="Skill Badges"
        subtitle="Earn badges named after legendary mathematicians and scientists, one tier at a time."
        actions={badges && (
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-extrabold"
            style={{ background: `${RAI.violet}1c`, color: RAI.violet }}>
            <Trophy className="w-4 h-4" />
            {claimedCount} / {total} claimed
          </span>
        )} />

      {badges && total > 0 && (
        <div className="-mt-2 mb-6 max-w-md">
          <ProgressBar value={(claimedCount / total) * 100} />
        </div>
      )}

      {failed && !badges && <div className="mb-6"><ErrorNote>We couldn't load your badges right now. Please try again in a moment.</ErrorNote></div>}

      <BadgeLeaderboard studentId={sid} />

      {!badges && !failed && (
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      )}

      {badges && (() => {
        const displayTier = viewingTier ?? currentTier;
        return (
          <div className="space-y-3">
            {tiers.filter((t) => t <= currentTier && t !== displayTier).map((t) => (
              <CompletedTierStrip
                key={t}
                tier={t}
                badges={badges.filter((b) => b.tier === t)}
                onClick={() => setViewingTier(t)}
              />
            ))}

            <div className="py-6 flex flex-col items-center">
              <div className="mb-4 text-center">
                <p className="text-xs font-extrabold uppercase tracking-widest" style={{ color: TIER_COLORS[displayTier] ?? RAI.navy }}>
                  Tier {displayTier}
                </p>
                <h2 className="font-display text-xl font-extrabold" style={{ color: RAI.ink }}>{TIER_NAMES[displayTier] ?? ""}</h2>
                {displayTier !== currentTier && (
                  <button
                    type="button"
                    onClick={() => setViewingTier(null)}
                    className="mt-2 text-xs font-bold hover:underline"
                    style={{ color: RAI.blue }}
                  >
                    ← Back to your active tier
                  </button>
                )}
              </div>
              <BadgeWheel
                tier={displayTier}
                badges={badges.filter((b) => b.tier === displayTier)}
                studentId={sid}
                onClaimed={handleClaimed}
              />
            </div>

            {tiers.filter((t) => t > currentTier).map((t) => (
              <LockedTierTeaser key={t} tier={t} />
            ))}
          </div>
        );
      })()}

      <AnimatePresence>
        {celebrate && (
          <ClaimOverlay
            badge={celebrate.badge}
            xp={celebrate.xp}
            tierJustCompleted={celebrate.tierJustCompleted}
            onClose={() => setCelebrate(null)}
          />
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
