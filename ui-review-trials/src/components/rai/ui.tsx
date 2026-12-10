// The Rai design kit: the student side's look (pastel backdrop, frosted
// white glass, periwinkle accents, navy ink — see StudentHome and the
// sign-in card) packaged as small building blocks, so the teacher, parent,
// school-admin and super-admin portals, MathLab and the quiz all share one
// visual language instead of each page re-deriving it.
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Search, Undo2, X } from "lucide-react";
import {
  createContext, useCallback, useContext, useEffect, useState,
  type ButtonHTMLAttributes, type ComponentType, type CSSProperties, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from "react";

// ── Tokens ───────────────────────────────────────────────────────────────────

export const RAI = {
  ink: "var(--rai-ink)",
  /** Secondary body text — 0.7 keeps it above 4.5:1 on the frosted panels. */
  inkSoft: "var(--rai-ink-soft)",
  inkFaint: "var(--rai-ink-faint)",
  line: "var(--rai-line)",
  /** CT purple, the student home page's accent. */
  violet: "var(--rai-violet)",
  /** The sign-in button's blue. */
  blue: "var(--rai-blue)",
  /** AI Explorer navy. */
  navy: "var(--rai-navy)",
  sky: "var(--rai-sky)",
  placeholder: "var(--rai-placeholder)",
  gradient: "var(--rai-gradient)",
  gradientViolet: "var(--rai-gradient-violet)",
  mint: "var(--rai-mint)",
  mintInk: "var(--rai-mint-ink)",
  peach: "var(--rai-peach)",
  peachInk: "var(--rai-peach-ink)",
  blush: "var(--rai-blush)",
  blushInk: "var(--rai-blush-ink)",
  amber: "var(--rai-amber)",
  amberInk: "var(--rai-amber-ink)",
} as const;

/** The card every staff page is built from (solid, light or dark with the device; index.css --rai-*). */
export const glass: CSSProperties = {
  background: "var(--rai-card)",
  borderColor: "var(--rai-card-line)",
  boxShadow: "var(--rai-card-shadow)",
};

/** The brighter tile that sits inside a glass panel. */
export const tile: CSSProperties = { background: "var(--rai-tile)", borderColor: RAI.line };

// ── Surfaces ─────────────────────────────────────────────────────────────────

export function GlassPanel({ children, className = "", style, delay = 0, as = "section" }: {
  children: ReactNode; className?: string; style?: CSSProperties; delay?: number; as?: "section" | "div" | "aside";
}) {
  const Tag = motion[as];
  return (
    <Tag className={`rounded-3xl border p-5 sm:p-6 ${className}`} style={{ ...glass, ...style }}
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </Tag>
  );
}

export function Tile({ children, className = "", style, onClick }: {
  children: ReactNode; className?: string; style?: CSSProperties; onClick?: () => void;
}) {
  const interactive = !!onClick;
  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={interactive ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick!(); } } : undefined}
      className={`rounded-2xl border p-4 ${interactive ? "cursor-pointer transition-transform hover:-translate-y-0.5" : ""} ${className}`}
      style={{ ...tile, ...style }}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, subtitle, action, icon: Icon }: {
  title: string; subtitle?: string; action?: ReactNode; icon?: ComponentType<{ className?: string; style?: CSSProperties }>;
}) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="font-display text-lg font-extrabold flex items-center gap-2" style={{ color: RAI.ink }}>
          {Icon && <Icon className="w-5 h-5 shrink-0" style={{ color: RAI.violet }} />}{title}
        </h2>
        {subtitle && <p className="text-sm font-semibold mt-0.5" style={{ color: RAI.inkFaint }}>{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }: {
  eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode;
}) {
  return (
    <motion.div className="flex flex-wrap items-end justify-between gap-4 mb-6"
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-extrabold uppercase tracking-[0.14em] mb-1" style={{ color: RAI.violet }}>{eyebrow}</p>}
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: RAI.ink }}>{title}</h1>
        {subtitle && <p className="text-sm sm:text-base font-semibold mt-1" style={{ color: RAI.inkSoft }}>{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.div>
  );
}

// ── Buttons ──────────────────────────────────────────────────────────────────

type Variant = "primary" | "violet" | "soft" | "ghost" | "danger" | "success";

const VARIANT: Record<Variant, CSSProperties> = {
  primary: { background: "var(--rai-btn)", color: "var(--rai-on-btn, rgb(var(--brand-on)))", boxShadow: "0 4px 0 var(--rai-btn-lip)" },
  violet: { background: "var(--rai-btn)", color: "var(--rai-on-btn, rgb(var(--brand-on)))", boxShadow: "0 4px 0 var(--rai-btn-lip)" },
  soft: { background: "var(--rai-tile)", color: RAI.ink, border: `1px solid ${RAI.line}` },
  ghost: { background: "transparent", color: RAI.inkSoft },
  danger: { background: RAI.blush, color: RAI.blushInk },
  success: { background: RAI.mint, color: RAI.mintInk },
};

export function RaiButton({ variant = "primary", size = "md", icon, busy, children, className = "", style, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; icon?: ReactNode; busy?: boolean }) {
  const pad = size === "sm" ? "px-3 py-1.5 text-xs" : size === "lg" ? "px-6 py-3.5 text-base" : "px-4 py-2.5 text-sm";
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-all hover:brightness-105 active:translate-y-[2px] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap ${pad} ${className}`}
      style={{ ...VARIANT[variant], ...style }}>
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

// ── Form fields (styled like the sign-in card's inputs) ──────────────────────

const fieldStyle: CSSProperties = { borderColor: "var(--rai-card-line)", background: "var(--rai-tile)", color: RAI.ink };

export function Field({ label, hint, icon: Icon, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & {
  label?: string; hint?: string; icon?: ComponentType<{ className?: string; style?: CSSProperties }>;
}) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="block text-sm font-bold mb-1.5" style={{ color: RAI.ink }}>{label}</span>}
      <span className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 border focus-within:ring-4 transition-shadow"
        style={{ ...fieldStyle, ["--tw-ring-color" as string]: "rgba(91,110,232,0.18)" }}>
        {Icon && <Icon className="w-4 h-4 shrink-0" style={{ color: RAI.blue }} />}
        <input {...rest} className="w-full bg-transparent text-sm outline-none placeholder:text-[#8890B5]" style={{ color: RAI.ink, ...rest.style }} />
      </span>
      {hint && <span className="block text-xs mt-1" style={{ color: RAI.inkFaint }}>{hint}</span>}
    </label>
  );
}

export function SelectField({ label, children, className = "", ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="block text-sm font-bold mb-1.5" style={{ color: RAI.ink }}>{label}</span>}
      <select {...rest} className="w-full rounded-xl px-3.5 py-2.5 border text-sm outline-none focus:ring-4"
        style={{ ...fieldStyle, ["--tw-ring-color" as string]: "rgba(91,110,232,0.18)" }}>
        {children}
      </select>
    </label>
  );
}

export function TextArea({ label, className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="block text-sm font-bold mb-1.5" style={{ color: RAI.ink }}>{label}</span>}
      <textarea {...rest} className="w-full rounded-xl px-3.5 py-2.5 border text-sm outline-none focus:ring-4 resize-y placeholder:text-[#8890B5]"
        style={{ ...fieldStyle, ["--tw-ring-color" as string]: "rgba(91,110,232,0.18)", ...rest.style }} />
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder = "Search…", className = "" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; className?: string;
}) {
  return (
    <span className={`flex items-center gap-2 rounded-full px-3.5 py-2 border ${className}`} style={fieldStyle}>
      <Search className="w-4 h-4 shrink-0" style={{ color: RAI.placeholder }} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-transparent text-sm outline-none placeholder:text-[#8890B5]" style={{ color: RAI.ink }} />
    </span>
  );
}

// ── Small display pieces ─────────────────────────────────────────────────────

export function Pill({ children, tone = "violet", className = "" }: {
  children: ReactNode; tone?: "violet" | "blue" | "mint" | "peach" | "blush" | "amber" | "grey"; className?: string;
}) {
  const t = {
    violet: { background: `color-mix(in srgb, ${RAI.violet} 11%, transparent)`, color: RAI.violet },
    blue: { background: `color-mix(in srgb, ${RAI.blue} 10%, transparent)`, color: RAI.blue },
    mint: { background: RAI.mint, color: RAI.mintInk },
    peach: { background: RAI.peach, color: RAI.peachInk },
    blush: { background: RAI.blush, color: RAI.blushInk },
    amber: { background: RAI.amber, color: RAI.amberInk },
    grey: { background: "rgba(31,36,64,0.06)", color: RAI.inkSoft },
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${className}`} style={t}>{children}</span>;
}

const AVATAR_TINTS = ["#7d6fea", "#5B6EE8", "#5062a4", "#3f8a80", "#c26a8a", "#b4823a"];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span className="inline-flex items-center justify-center rounded-full text-white font-extrabold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.36, background: AVATAR_TINTS[h % AVATAR_TINTS.length] }}>
      {initials}
    </span>
  );
}

export function StatTile({ icon: Icon, label, value, hint, accent = RAI.violet, delay = 0 }: {
  icon: ComponentType<{ className?: string; style?: CSSProperties }>; label: string; value: ReactNode; hint?: string; accent?: string; delay?: number;
}) {
  return (
    <motion.div className="rounded-3xl border p-5 flex flex-col gap-3" style={glass}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.35 }}>
      <span className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${accent}1c` }}>
        <Icon className="w-5 h-5" style={{ color: accent }} />
      </span>
      <div>
        <p className="font-display text-3xl font-extrabold leading-none" style={{ color: RAI.ink }}>{value}</p>
        <p className="text-sm font-bold mt-1.5" style={{ color: RAI.inkSoft }}>{label}</p>
        {hint && <p className="text-xs mt-0.5" style={{ color: RAI.inkFaint }}>{hint}</p>}
      </div>
    </motion.div>
  );
}

export function Meter({ value, max = 100, color = RAI.violet, height = 8 }: { value: number; max?: number; color?: string; height?: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ height, background: "rgba(31,36,64,0.07)" }}>
      <motion.div className="h-full rounded-full" style={{ background: color }}
        initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}

export function Ring({ value, max = 100, size = 64, stroke = 7, color = RAI.violet, label }: {
  value: number; max?: number; size?: number; stroke?: number; color?: string; label?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(31,36,64,0.08)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <span className="absolute text-xs font-extrabold" style={{ color: RAI.ink }}>{label ?? `${Math.round(pct * 100)}%`}</span>
    </span>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: {
  icon: ComponentType<{ className?: string; style?: CSSProperties }>; title: string; text?: string; action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-10 px-4">
      <span className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1" style={{ background: `color-mix(in srgb, ${RAI.violet} 9%, transparent)` }}>
        <Icon className="w-7 h-7" style={{ color: RAI.violet }} />
      </span>
      <p className="font-display font-extrabold" style={{ color: RAI.ink }}>{title}</p>
      {text && <p className="text-sm max-w-sm" style={{ color: RAI.inkSoft }}>{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold rounded-xl px-4 py-3" style={{ background: RAI.blush, color: RAI.blushInk }}>{children}</p>;
}

/** Segmented pill tabs, like the MathLab mode switch. */
export function Tabs<T extends string>({ value, onChange, items }: {
  value: T; onChange: (v: T) => void; items: { id: T; label: ReactNode; count?: number }[];
}) {
  return (
    <div className="inline-flex flex-wrap rounded-full p-1 border gap-0.5" role="tablist" style={{ background: "var(--rai-tile)", borderColor: RAI.line }}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button key={it.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(it.id)}
            className="relative rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-extrabold transition-colors"
            style={{ color: on ? "#fff" : RAI.inkSoft }}>
            {on && <motion.span layoutId={`tabs-${items.map((i) => i.id).join("-")}`} className="absolute inset-0 rounded-full" style={{ background: RAI.gradient }} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative inline-flex items-center gap-1.5">
              {it.label}
              {it.count !== undefined && (
                <span className="rounded-full px-1.5 text-cap leading-4" style={{ background: on ? "rgba(255,255,255,0.28)" : "rgba(31,36,64,0.08)" }}>{it.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ── Modal ────────────────────────────────────────────────────────────────────

export function Modal({ open, onClose, title, subtitle, children, footer, width = 520 }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0" style={{ background: "rgba(31,36,64,0.28)", backdropFilter: "blur(3px)" }} onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className="relative w-full max-h-[90vh] overflow-y-auto rounded-[28px] border p-6"
            style={{ maxWidth: width, background: "var(--rai-card)", borderColor: "var(--rai-card-line)", boxShadow: "0 30px 80px -20px rgba(20,22,50,0.45)" }}
            initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}>
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-black/5">
              <X className="w-4 h-4" style={{ color: RAI.inkSoft }} />
            </button>
            <h3 className="font-display text-xl font-extrabold pr-8" style={{ color: RAI.ink }}>{title}</h3>
            {subtitle && <p className="text-sm mt-1" style={{ color: RAI.inkSoft }}>{subtitle}</p>}
            <div className="mt-5">{children}</div>
            {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Toasts ───────────────────────────────────────────────────────────────────

type Toast = { id: number; text: string; tone: "ok" | "error"; undo?: () => void; ms?: number };
const ToastCtx = createContext<(text: string, tone?: "ok" | "error") => void>(() => {});
const UndoCtx = createContext<(text: string, run: () => unknown) => void>(() => {});

const UNDO_MS = 6000;

export function ToastHost({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const drop = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => drop(id), 3600);
  }, [drop]);
  // A destructive action waits a few seconds with an Undo button before it really runs.
  const undoable = useCallback((text: string, run: () => unknown) => {
    const id = Date.now() + Math.random();
    const timer = setTimeout(() => { drop(id); void run(); }, UNDO_MS);
    setToasts((t) => [...t, { id, text, tone: "ok", ms: UNDO_MS, undo: () => { clearTimeout(timer); drop(id); } }]);
  }, [drop]);
  return (
    <ToastCtx.Provider value={push}>
      <UndoCtx.Provider value={undoable}>
        {children}
        <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 items-end pointer-events-none" aria-live="polite">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div key={t.id} className="pointer-events-auto relative flex items-center gap-2 overflow-hidden rounded-2xl px-4 py-3 text-sm font-bold shadow-lg border max-w-sm"
                style={{ background: "var(--rai-card)", borderColor: RAI.line, color: t.tone === "ok" ? RAI.ink : RAI.blushInk }}
                initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}>
                <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: t.undo ? RAI.amber : t.tone === "ok" ? RAI.mint : RAI.blush }}>
                  {t.undo ? <Undo2 className="w-3.5 h-3.5" style={{ color: RAI.amberInk }} /> : t.tone === "ok" ? <Check className="w-3.5 h-3.5" style={{ color: RAI.mintInk }} /> : <X className="w-3.5 h-3.5" style={{ color: RAI.blushInk }} />}
                </span>
                {t.text}
                {t.undo && (
                  <>
                    <button type="button" onClick={t.undo} className="ml-2 rounded-full px-3 py-1 text-sm font-extrabold transition-colors"
                      style={{ background: "color-mix(in srgb, var(--rai-blue) 14%, transparent)", color: RAI.blue }}>Undo</button>
                    <motion.span aria-hidden="true" className="absolute bottom-0 left-0 h-[3px]" style={{ background: RAI.blue }}
                      initial={{ width: "100%" }} animate={{ width: "0%" }} transition={{ duration: (t.ms ?? UNDO_MS) / 1000, ease: "linear" }} />
                  </>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </UndoCtx.Provider>
    </ToastCtx.Provider>
  );
}

/** `undoable("Class deleted", () => deleteIt())` — shows the message with Undo for a few
 *  seconds, then runs the action unless Undo was pressed. */
export const useUndo = () => useContext(UndoCtx);

export const useToast = () => useContext(ToastCtx);

/** "3 days ago" style relative time for activity columns. */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString();
}

export function errText(e: unknown, fallback = "Something went wrong") {
  return e instanceof Error ? e.message : fallback;
}
