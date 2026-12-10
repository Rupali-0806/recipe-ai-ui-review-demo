// Reads a CSS custom property (defined in index.css as an R G B triplet,
// e.g. "253 247 255") with Tailwind's alpha-value placeholder, so classes
// like bg-surface/50 still work. Only the neutral tokens below are wired
// to variables — see index.css for why brand colors aren't.
function withOpacity(cssVar) {
  return ({ opacityValue }) =>
    opacityValue === undefined ? `rgb(var(${cssVar}))` : `rgb(var(${cssVar}) / ${opacityValue})`;
}

/** @type {import('tailwindcss').Config} */
export default {
  // No element carries `.dark` any more (the app has one light theme), so
  // stray dark: variants stay inert instead of following the OS setting.
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Junior look (theme/junior.css): Lexend throughout — designed from reading research for easier, faster reading.
        kid: ["Lexend", "system-ui", "sans-serif"],
        kidbody: ["Lexend", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
        sans: ["Atkinson Hyperlegible", "system-ui", "sans-serif"],
      },
      fontSize: {
        // The type scale (font size only; line height comes from leading-* or the element).
        // Every text size in the app uses one of these — see docs/STYLE_GUIDE.md.
        cap: "12px", meta: "13px", ui: "14px", copy: "15px", "copy-lg": "16px", lead: "18px",
        h6: "20px", h5: "24px", h4: "28px", h3: "32px", h2: "40px", h1: "48px",
        "display-lg": ["48px", { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "800" }],
        "headline-lg": ["32px", { lineHeight: "1.2", fontWeight: "700" }],
        "headline-lg-mobile": ["28px", { lineHeight: "1.2", fontWeight: "700" }],
        "headline-md": ["24px", { lineHeight: "1.3", fontWeight: "700" }],
        "body-lg": ["18px", { lineHeight: "1.6", fontWeight: "400" }],
        "body-md": ["16px", { lineHeight: "1.6", fontWeight: "400" }],
        "label-md": ["14px", { lineHeight: "1.2", letterSpacing: "0.01em", fontWeight: "600" }],
      },
      // One palette for the whole app: the Rai look (components/rai/ui.tsx —
      // periwinkle/violet accents, navy ink, frosted white over the pastel
      // backdrop). The Material-style names are kept so existing classes
      // (bg-primary, text-on-surface, …) resolve to Rai values instead of a
      // second, competing palette.
      colors: {
        // Junior look tokens (theme/junior.css), e.g. bg-k-surface, text-k-ink-soft, bg-k-primary/20.
        k: {
          "bg-top": "rgb(var(--k-bg-top) / <alpha-value>)",
          "bg-mid": "rgb(var(--k-bg-mid) / <alpha-value>)",
          "bg-bottom": "rgb(var(--k-bg-bottom) / <alpha-value>)",
          "surface": "rgb(var(--k-surface) / <alpha-value>)",
          "surface-2": "rgb(var(--k-surface-2) / <alpha-value>)",
          "surface-3": "rgb(var(--k-surface-3) / <alpha-value>)",
          "border": "rgb(var(--k-border) / <alpha-value>)",
          "ink": "rgb(var(--k-ink) / <alpha-value>)",
          "ink-soft": "rgb(var(--k-ink-soft) / <alpha-value>)",
          "ink-faint": "rgb(var(--k-ink-faint) / <alpha-value>)",
          "primary": "rgb(var(--k-primary) / <alpha-value>)",
          "primary-lip": "rgb(var(--k-primary-lip) / <alpha-value>)",
          "primary-soft": "rgb(var(--k-primary-soft) / <alpha-value>)",
          "on-primary": "rgb(var(--k-on-primary) / <alpha-value>)",
          "primary-ink": "rgb(var(--k-primary-ink) / <alpha-value>)",
          "sun": "rgb(var(--k-sun) / <alpha-value>)",
          "sun-lip": "rgb(var(--k-sun-lip) / <alpha-value>)",
          "sun-soft": "rgb(var(--k-sun-soft) / <alpha-value>)",
          "sun-ink": "rgb(var(--k-sun-ink) / <alpha-value>)",
          "mint": "rgb(var(--k-mint) / <alpha-value>)",
          "mint-lip": "rgb(var(--k-mint-lip) / <alpha-value>)",
          "mint-soft": "rgb(var(--k-mint-soft) / <alpha-value>)",
          "mint-ink": "rgb(var(--k-mint-ink) / <alpha-value>)",
          "coral": "rgb(var(--k-coral) / <alpha-value>)",
          "coral-lip": "rgb(var(--k-coral-lip) / <alpha-value>)",
          "coral-soft": "rgb(var(--k-coral-soft) / <alpha-value>)",
          "coral-ink": "rgb(var(--k-coral-ink) / <alpha-value>)",
          "sky": "rgb(var(--k-sky) / <alpha-value>)",
          "sky-lip": "rgb(var(--k-sky-lip) / <alpha-value>)",
          "sky-soft": "rgb(var(--k-sky-soft) / <alpha-value>)",
          "sky-ink": "rgb(var(--k-sky-ink) / <alpha-value>)",
          "teal": "rgb(var(--k-teal) / <alpha-value>)",
          "teal-lip": "rgb(var(--k-teal-lip) / <alpha-value>)",
          "teal-soft": "rgb(var(--k-teal-soft) / <alpha-value>)",
          "board": "rgb(var(--k-board) / <alpha-value>)",
        },
        rai: {
          ink: "#1F2440",
          violet: "#7d6fea",
          blue: "#5B6EE8",
          navy: "#5062a4",
          sky: "#97A2F0",
          placeholder: "#8890B5",
          mint: "#dcfce7",
          "mint-ink": "#15803d",
          peach: "#fdeee3",
          "peach-ink": "#b45f2b",
          blush: "#fde4e6",
          "blush-ink": "#b3261e",
          amber: "#fef3c7",
          "amber-ink": "#a16207",
        },
        primary: {
          DEFAULT: "#5B6EE8",
          container: "#7d6fea",
          fixed: "#e6e9fd",
          "fixed-dim": "#c9cffa",
        },
        "on-primary": {
          DEFAULT: "#ffffff",
          container: "#ffffff",
          fixed: "#1F2440",
          "fixed-variant": "#4453c4",
        },
        secondary: {
          DEFAULT: "#7d6fea",
          container: "#ece9fd",
          fixed: "#ece9fd",
          "fixed-dim": "#d6d0fa",
        },
        "on-secondary": {
          DEFAULT: "#ffffff",
          container: "#5b4fd0",
        },
        tertiary: {
          DEFAULT: "#a16207",
          container: "#fde68a",
          fixed: "#fef3c7",
          "fixed-dim": "#fde68a",
        },
        "on-tertiary": {
          DEFAULT: "#ffffff",
          container: "#713f12",
          "fixed-variant": "#a16207",
        },
        surface: {
          DEFAULT: withOpacity("--color-surface"),
          dim: withOpacity("--color-surface-dim"),
          bright: withOpacity("--color-surface-bright"),
          "container-lowest": withOpacity("--color-surface-container-lowest"),
          "container-low": withOpacity("--color-surface-container-low"),
          container: withOpacity("--color-surface-container"),
          "container-high": withOpacity("--color-surface-container-high"),
          "container-highest": withOpacity("--color-surface-container-highest"),
          variant: withOpacity("--color-surface-variant"),
        },
        "on-surface": {
          DEFAULT: withOpacity("--color-on-surface"),
          variant: withOpacity("--color-on-surface-variant"),
        },
        outline: {
          DEFAULT: withOpacity("--color-outline"),
          variant: withOpacity("--color-outline-variant"),
        },
        error: {
          DEFAULT: "#b3261e",
          container: "#fde4e6",
        },
        "on-error": {
          DEFAULT: "#ffffff",
          container: "#8c1d18",
        },
        inverse: {
          surface: "#1F2440",
          "on-surface": "#f4f5fd",
          primary: "#c9cffa",
        },
        mint: { 300: "#dcfce7", 400: "#bbf7d0", 500: "#4ade80" },
        peach: { 300: "#fdeee3", 400: "#fbd5bb", 500: "#f59e6b" },
        sky: { 300: "#e6e9fd", 400: "#c9cffa", 500: "#97A2F0" },
      },
      borderRadius: {
        sm: "0.5rem",
        DEFAULT: "1rem",
        md: "1.5rem",
        lg: "2rem",
        xl: "3rem",
      },
      boxShadow: {
        soft: "0 18px 44px -28px rgba(35, 40, 80, 0.45)",
        "soft-lg": "0 22px 50px -24px rgba(35, 40, 80, 0.5)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "pop-in": "popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
        shake: "shake 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97)",
        shimmer: "shimmer 2s linear infinite",
        "glow-pulse": "glowPulse 2.2s ease-in-out infinite",
        "confetti-fall": "confettiFall 2.6s ease-in forwards",
        "spin-slow": "spin 8s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        popIn: {
          "0%": { transform: "scale(0.92)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        shake: {
          "10%, 90%": { transform: "translateX(-1px)" },
          "20%, 80%": { transform: "translateX(2px)" },
          "30%, 50%, 70%": { transform: "translateX(-6px)" },
          "40%, 60%": { transform: "translateX(6px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        glowPulse: {
          "0%, 100%": { opacity: "0.6", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.08)" },
        },
        confettiFall: {
          "0%": { transform: "translateY(-10vh) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(110vh) rotate(540deg)", opacity: "0" },
        },
      },
    },
  },
  plugins: [],
};
