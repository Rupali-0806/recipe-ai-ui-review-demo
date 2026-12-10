// A lesson's or experiment's status as a slim coloured strip along the bottom
// edge of its tile: green = completed, yellow = in progress (resume it),
// red = not started. The tile must be `relative overflow-hidden`.
export type LightStatus = "not_started" | "in_progress" | "completed";

const EDGE: Record<LightStatus, { color: string; label: string }> = {
  not_started: { color: "#ef4444", label: "Not started" },
  in_progress: { color: "#f5b82e", label: "In progress" },
  completed: { color: "#22c55e", label: "Completed" },
};

export function StatusEdge({ status }: { status: LightStatus }) {
  const { color, label } = EDGE[status];
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[4px]"
        style={{ background: `linear-gradient(90deg, ${color}cc, ${color})` }} />
      <span className="sr-only">{label}</span>
    </>
  );
}
