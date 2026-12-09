// The AI Explorer module list and its C / R badge, shared by the roadmap tiles,
// the activity page and Rai's guide (kept apart from the page so the roadmap
// doesn't download the page or the guide).

// The AI Explorer experiments, in roadmap order, from the database (filled from
// the lesson catalog after sign-in, see features/catalog/store). `type` is "C"
// (classification) or "R" (regression: predicting a number). `grade` is the grade
// it suits best (any experiment can be played at any grade, see gradeLesson.ts).
export const AI_EXPLORER_MODULES: { id: string; title: string; type: "C" | "R"; grade: number | null }[] = [];

// The C / R corner card on each AI Explorer tile: whether the module teaches
// classification (sort into a group) or regression (predict a number).
export const AI_TYPE = {
  C: { name: "Classification", bg: "rgba(125,111,234,0.12)", border: "rgba(125,111,234,0.3)", ink: "#5b4fd0" },
  R: { name: "Regression", bg: "#dcfce7", border: "rgba(21,128,61,0.25)", ink: "#15803d" },
} as const;

export function TypeCard({ type, size = 28 }: { type: "C" | "R"; size?: number }) {
  const t = AI_TYPE[type];
  return (
    <span className="inline-flex items-center justify-center rounded-lg border font-display font-extrabold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.5, background: t.bg, borderColor: t.border, color: t.ink,
        boxShadow: "0 3px 8px -4px rgba(31,36,64,0.35)" }}
      title={t.name} aria-hidden="true">
      {type}
    </span>
  );
}
