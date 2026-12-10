// "My looks": where a student picks the junior, middle or senior look and
// light, dark or automatic (follow the device). Shown on the profile page in
// every look, so a student can always switch back.
import { motion } from "framer-motion";
import { Check, Laptop, Moon, Palette, Sun, type LucideIcon } from "lucide-react";
import { useUiTheme, type ColorMode, type UiKind } from "@/theme/UiTheme";

/** The middle look in miniature: graph paper, outlined blocks with hard shadows, a violet hero. */
function MiddlePreview() {
  const ink = "#181426";
  return (
    <svg viewBox="0 0 160 96" className="w-full h-auto rounded-2xl" aria-hidden="true">
      <defs>
        <pattern id="lpm-grid" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke={ink} strokeOpacity="0.07" strokeWidth="0.6" /></pattern>
        <pattern id="lpm-grid2" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M6 0H0V6" fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="0.5" /></pattern>
      </defs>
      <rect width="160" height="96" fill="#fbf6ec" />
      <rect width="160" height="96" fill="url(#lpm-grid)" />
      {/* top bar */}
      <rect x="8" y="5" width="12" height="8" rx="2" fill={ink} />
      <rect x="25" y="5.5" width="32" height="7.5" rx="2" fill="#ffffff" stroke={ink} strokeWidth="0.9" /><rect x="26.5" y="7" width="10" height="4.5" rx="1.2" fill="#6a4cff" />
      <rect x="68" y="5.5" width="22" height="7.5" rx="2" fill="#ffffff" stroke={ink} strokeWidth="0.9" />
      <rect x="132" y="5.5" width="20" height="7.5" rx="2" fill="#ffffff" stroke={ink} strokeWidth="0.9" /><rect x="133.5" y="7" width="4.5" height="4.5" rx="1" fill="#c8f246" />
      {/* hero */}
      <rect x="10" y="19" width="142" height="32" rx="5" fill={ink} />
      <rect x="8" y="17" width="142" height="32" rx="5" fill="#6a4cff" stroke={ink} strokeWidth="1.1" />
      <rect x="8" y="17" width="142" height="32" rx="5" fill="url(#lpm-grid2)" />
      <rect x="14" y="22" width="30" height="5" rx="1.5" fill="#ffffff" />
      <rect x="46" y="21" width="20" height="7" rx="1.8" fill="#c8f246" stroke={ink} strokeWidth="0.9" transform="rotate(-3 56 24.5)" />
      <rect x="14" y="33" width="62" height="11" rx="2.5" fill="#ffffff" stroke={ink} strokeWidth="0.9" />
      <rect x="18" y="35.5" width="6" height="6" rx="1.5" fill="#369cff" stroke={ink} strokeWidth="0.7" />
      <rect x="62" y="35.5" width="11" height="6" rx="1.5" fill="#c8f246" stroke={ink} strokeWidth="0.7" />
      <circle cx="130" cy="31" r="10" fill="#ffc531" stroke={ink} strokeWidth="1.1" />
      <circle cx="130" cy="32" r="7" fill="#7d6fea" /><circle cx="127.6" cy="30.6" r="1.3" fill="#fff" /><circle cx="132.4" cy="30.6" r="1.3" fill="#fff" />
      <ellipse cx="130" cy="43" rx="11" ry="2.6" fill="#c8f246" stroke={ink} strokeWidth="0.9" />
      {/* module boxes */}
      {[0, 1].map((c) => (
        <g key={c}>
          <rect x={10 + c * 74} y="57" width="70" height="34" rx="5" fill={ink} />
          <rect x={8 + c * 74} y="55" width="70" height="34" rx="5" fill="#ffffff" stroke={ink} strokeWidth="1.1" />
          <path d={`M${8 + c * 74} 60 a5 5 0 0 1 5 -5 h60 a5 5 0 0 1 5 5 v8 h-70z`} fill={c ? "#12b6a4" : "#6a4cff"} stroke={ink} strokeWidth="1.1" />
          <rect x={12 + c * 74} y="57.5" width="7" height="7" rx="1.8" fill="#ffffff" stroke={ink} strokeWidth="0.8" />
          <rect x={22 + c * 74} y="59.5" width="26" height="3" rx="1.5" fill="#ffffff" />
          <rect x={12 + c * 74} y="71" width="29" height="14" rx="2.5" fill="#ffffff" stroke={ink} strokeWidth="0.8" />
          <rect x={45 + c * 74} y="71" width="29" height="14" rx="2.5" fill="#ffffff" stroke={ink} strokeWidth="0.8" />
        </g>
      ))}
    </svg>
  );
}

function LookPreview({ kind }: { kind: UiKind }) {
  // A tiny drawing of each look, so the choice is visual rather than a word.
  if (kind === "middle") return <MiddlePreview />;
  return kind === "junior" ? (
    // The junior look in miniature: side menu, the Today card with Rio, the learning path, rewards.
    <svg viewBox="0 0 160 96" className="w-full h-auto rounded-2xl" aria-hidden="true">
      <rect width="160" height="96" fill="#f7f6fc" />
      {/* side menu */}
      <rect x="0" y="0" width="30" height="96" fill="#ffffff" />
      <rect x="29.5" y="0" width="0.8" height="96" fill="#e9e6f4" />
      <rect x="5" y="6" width="14" height="5" rx="1.5" fill="#1b1948" />
      <rect x="4" y="17" width="22" height="7" rx="2.5" fill="#edeaff" /><rect x="6" y="18.5" width="4" height="4" rx="1.2" fill="#6c5cf5" />
      {[27, 35, 43].map((y) => <g key={y}><rect x="6" y={y} width="4" height="4" rx="1.2" fill="#eceaf6" /><rect x="12" y={y + 1} width="11" height="2" rx="1" fill="#c9c6dd" /></g>)}
      {/* Today card */}
      <rect x="35" y="8" width="88" height="30" rx="5" fill="#ffffff" />
      <circle cx="116" cy="12" r="14" fill="#edeaff" />
      <rect x="40" y="13" width="14" height="3.5" rx="1.75" fill="#edeaff" />
      <rect x="40" y="19" width="40" height="4.5" rx="2" fill="#1b1948" />
      <rect x="40" y="28" width="20" height="6" rx="2.5" fill="#6c5cf5" />
      <circle cx="108" cy="24" r="8" fill="#7d6fea" /><circle cx="105.5" cy="22.5" r="1.4" fill="#fff" /><circle cx="110.5" cy="22.5" r="1.4" fill="#fff" />
      {/* the path */}
      <path d="M44 50 C44 56, 56 56, 56 62 C56 68, 66 68, 66 74 C66 80, 56 80, 56 86" fill="none" stroke="#e1dcf5" strokeWidth="2" strokeDasharray="0.1 4" strokeLinecap="round" />
      <circle cx="44" cy="50" r="5" fill="#22be84" /><circle cx="56" cy="62" r="5" fill="#ffc83d" /><circle cx="66" cy="74" r="5" fill="#6c5cf5" />
      <circle cx="56" cy="86" r="5" fill="#ffffff" stroke="#309efa" strokeWidth="1.4" />
      {[50, 62, 74, 86].map((y, i) => <rect key={y} x={[52, 64, 74, 64][i]} y={y - 1.5} width="34" height="3" rx="1.5" fill="#d9d6ea" />)}
      {/* rewards */}
      {[8, 30, 52].map((y, i) => (
        <g key={y}><rect x="128" y={y} width="27" height="18" rx="4" fill="#ffffff" />
          <rect x="131" y={y + 3} width="6" height="6" rx="1.8" fill={["#6c5cf5", "#ff6b6b", "#ffc83d"][i]} />
          <rect x="131" y={y + 12} width="20" height="2.5" rx="1.25" fill="#e9e6f4" /></g>
      ))}
    </svg>
  ) : (
    <svg viewBox="0 0 160 96" className="w-full h-auto rounded-2xl" aria-hidden="true">
      <defs>
        <radialGradient id="lps-bg" cx="0.3" cy="0" r="0.9"><stop offset="0" stopColor="#dedbff" /><stop offset="1" stopColor="#f6f7fb" /></radialGradient>
        <radialGradient id="lps-glow" cx="0.1" cy="0" r="0.8"><stop offset="0" stopColor="#5850ec" stopOpacity="0.75" /><stop offset="1" stopColor="#5850ec" stopOpacity="0" /></radialGradient>
        <radialGradient id="lps-glow2" cx="1" cy="1" r="0.7"><stop offset="0" stopColor="#14b8a6" stopOpacity="0.5" /><stop offset="1" stopColor="#14b8a6" stopOpacity="0" /></radialGradient>
        <pattern id="lps-grid" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M6 0H0V6" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.5" /></pattern>
      </defs>
      <rect width="160" height="96" fill="url(#lps-bg)" />
      {/* top bar */}
      <rect x="8" y="6" width="14" height="6" rx="2" fill="#111427" />
      <rect x="27" y="5" width="30" height="8" rx="2.5" fill="#ffffff" stroke="#e2e5ee" strokeWidth="0.6" /><rect x="28.5" y="6.5" width="10" height="5" rx="1.5" fill="#111427" />
      <rect x="68" y="5" width="22" height="8" rx="2.5" fill="#ffffff" stroke="#e2e5ee" strokeWidth="0.6" />
      <rect x="132" y="5" width="20" height="8" rx="2.5" fill="#ffffff" stroke="#e2e5ee" strokeWidth="0.6" />
      {/* studio hero */}
      <rect x="8" y="17" width="144" height="34" rx="5" fill="#111427" />
      <rect x="8" y="17" width="144" height="34" rx="5" fill="url(#lps-glow)" />
      <rect x="8" y="17" width="144" height="34" rx="5" fill="url(#lps-glow2)" />
      <rect x="8" y="17" width="144" height="34" rx="5" fill="url(#lps-grid)" />
      <rect x="15" y="24" width="48" height="5" rx="2" fill="#ffffff" />
      <rect x="15" y="33" width="58" height="11" rx="3" fill="#ffffff" fillOpacity="0.1" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="0.5" />
      <rect x="59" y="35.5" width="12" height="6" rx="2" fill="#ffffff" />
      <circle cx="132" cy="31" r="8" fill="#7d6fea" /><circle cx="129.5" cy="29.5" r="1.4" fill="#fff" /><circle cx="134.5" cy="29.5" r="1.4" fill="#fff" />
      <ellipse cx="132" cy="44" rx="11" ry="2.6" fill="none" stroke="#b4aeff" strokeWidth="0.8" />
      {/* module boxes */}
      {[0, 1].map((c) => (
        <g key={c}>
          <rect x={8 + c * 74} y="55" width="70" height="36" rx="5" fill="#ffffff" stroke="#e2e5ee" strokeWidth="0.6" />
          <path d={`M${8 + c * 74} 60 a5 5 0 0 1 5 -5 h60 a5 5 0 0 1 5 5 v8 h-70z`} fill="#111427" />
          <rect x={12 + c * 74} y="58" width="7" height="7" rx="2" fill={c ? "#14b8a6" : "#5850ec"} />
          <rect x={22 + c * 74} y="60" width="26" height="3" rx="1.5" fill="#ffffff" />
          <rect x={12 + c * 74} y="72" width="29" height="15" rx="3" fill="#f5f6fa" stroke="#e2e5ee" strokeWidth="0.5" />
          <rect x={45 + c * 74} y="72" width="29" height="15" rx="3" fill="#f5f6fa" stroke="#e2e5ee" strokeWidth="0.5" />
        </g>
      ))}
    </svg>
  );
}

export function LooksCard() {
  const { kind, mode, setKind, setMode, gradeKind, grade } = useUiTheme();
  const looks: { id: UiKind; title: string; sub: string }[] = [
    { id: "junior", title: "Junior", sub: "Grades 5–6 · your learning path, with Rio" },
    { id: "middle", title: "Middle", sub: "Grades 7–8 · bold and graphic" },
    { id: "senior", title: "Senior", sub: "Grades 9–10 · sleek and focused" },
  ];
  const modes: { id: ColorMode; label: string; icon: LucideIcon }[] = [
    { id: "light", label: kind === "junior" ? "Day" : "Light", icon: Sun }, { id: "dark", label: kind === "junior" ? "Night" : "Dark", icon: Moon }, { id: "system", label: "Automatic", icon: Laptop },
  ];

  return (
    <section className="rounded-[28px] border-2 border-k-border bg-k-surface p-5 sm:p-6 text-k-ink" style={{ boxShadow: "var(--k-card-shadow)" }} aria-labelledby="looks-title">
      <div className="mb-4 flex items-center gap-2">
        <Palette className="h-5 w-5 text-k-primary-ink" />
        <h2 id="looks-title" className="font-kid text-xl font-semibold">My looks</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="App look">
        {looks.map((l) => {
          const on = kind === l.id;
          return (
            <button key={l.id} type="button" role="radio" aria-checked={on} onClick={() => setKind(l.id)}
              className={`relative rounded-[22px] border-2 p-2.5 text-left transition-all ${on ? "border-k-primary bg-k-primary-soft" : "border-k-border bg-k-surface-2 hover:border-k-primary/50"}`}
              style={on ? { boxShadow: "0 calc(4px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" } : { boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-border))" }}>
              <LookPreview kind={l.id} />
              <span className="mt-2.5 flex items-center justify-between gap-2 px-1">
                <span>
                  <span className="block font-kid text-lg font-semibold">{l.title}</span>
                  <span className="block text-xs font-bold text-k-ink-soft">{l.sub}</span>
                </span>
                {on && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-k-primary text-k-on-primary"><Check className="h-4 w-4" strokeWidth={3} /></span>}
              </span>
              {gradeKind === l.id && <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-cap font-extrabold text-[#3b2fb0]">{grade ? `Made for grade ${grade}` : "Recommended"}</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        <p className="mb-2 text-sm font-extrabold text-k-ink-soft">{kind === "junior" ? "Day or night" : "Light or dark"}</p>
        <div className="relative grid grid-cols-3 rounded-full bg-k-surface-2 p-1.5" role="radiogroup" aria-label="Colour mode">
          {modes.map((m) => {
            const on = mode === m.id;
            return (
              <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => setMode(m.id)}
                className="relative z-10 flex h-11 items-center justify-center gap-2 rounded-full font-kid font-semibold">
                {on && <motion.span layoutId="looks-mode" className="absolute inset-0 rounded-full bg-k-primary" style={{ boxShadow: "0 calc(3px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <m.icon className={`relative h-4 w-4 ${on ? "text-white" : "text-k-primary-ink"}`} />
                <span className={`relative ${on ? "text-white" : "text-k-ink"}`}>{m.label}</span>
              </button>
            );
          })}
        </div>
        </div>
    </section>
  );
}
