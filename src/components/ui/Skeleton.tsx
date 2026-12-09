import clsx from "clsx";
import type { CSSProperties } from "react";

// Placeholders shown while a page's data loads, in the shape of what's coming,
// so the layout doesn't jump. A soft light sweeps across them (.skeleton in index.css).

/** One frosted placeholder block. */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" className={clsx("skeleton rounded-2xl", className)} style={style} />;
}

const panel = "rounded-3xl border p-5 sm:p-6";
const panelStyle: CSSProperties = {
  background: "rgba(255,255,255,0.55)", borderColor: "rgba(255,255,255,0.7)",
  backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
};

/** Rows of a list or table: avatar (optional), two lines, a pill. */
export function ListSkeleton({ rows = 5, avatar = true }: { rows?: number; avatar?: boolean }) {
  return (
    <div className="flex flex-col gap-2.5 py-1" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border px-4 py-3"
          style={{ background: "rgba(255,255,255,0.6)", borderColor: "rgba(31,36,64,0.06)" }}>
          {avatar && <Skeleton className="h-9 w-9 shrink-0 !rounded-full" />}
          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3.5 !rounded-full" style={{ width: `${55 - (i % 3) * 10}%` }} />
            <Skeleton className="h-2.5 !rounded-full" style={{ width: `${35 - (i % 2) * 8}%` }} />
          </div>
          <Skeleton className="h-6 w-16 shrink-0 !rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** A whole portal page: header, optional stat tiles, then panels of rows (or a form). */
export function PageSkeleton({ tiles = 0, panels = 1, rows = 4, form = false, header = true }: {
  tiles?: number; panels?: number; rows?: number; form?: boolean;
  /** false when the page's real header is already showing above this. */
  header?: boolean;
}) {
  return (
    <div className="space-y-5" role="status" aria-label="Loading">
      {header && <div className="space-y-2.5 pt-1">
        <Skeleton className="h-3 w-28 !rounded-full" />
        <Skeleton className="h-8 w-72 max-w-full !rounded-xl" />
        <Skeleton className="h-3.5 w-96 max-w-full !rounded-full" />
      </div>}
      {tiles > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: tiles }).map((_, i) => (
            <div key={i} className={panel} style={panelStyle}>
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 shrink-0 !rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-2.5 w-2/3 !rounded-full" />
                  <Skeleton className="h-6 w-1/2 !rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className={clsx("grid gap-5", panels > 1 && "lg:grid-cols-2")}>
        {Array.from({ length: panels }).map((_, i) => (
          <div key={i} className={panel} style={panelStyle}>
            <Skeleton className="h-5 w-44 mb-4 !rounded-lg" />
            {form ? (
              <div className="space-y-4">
                {Array.from({ length: rows }).map((_, j) => (
                  <div key={j} className="space-y-2">
                    <Skeleton className="h-2.5 w-24 !rounded-full" />
                    <Skeleton className="h-11 w-full !rounded-xl" />
                  </div>
                ))}
              </div>
            ) : <ListSkeleton rows={rows} />}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A conversation thread: bubbles left and right. */
export function ChatSkeleton({ bubbles = 4 }: { bubbles?: number }) {
  return (
    <div className="flex flex-col gap-3 py-2" role="status" aria-label="Loading">
      {Array.from({ length: bubbles }).map((_, i) => (
        <div key={i} className={clsx("flex", i % 2 ? "justify-end" : "justify-start")}>
          <Skeleton className="h-12 !rounded-2xl" style={{ width: `${48 + (i % 3) * 12}%` }} />
        </div>
      ))}
    </div>
  );
}
