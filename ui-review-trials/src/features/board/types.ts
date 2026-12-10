// The explanation board: one animated canvas that both the module guides (the
// narrated "Start here" lesson of every module) and the agent's answers to
// students' doubts are drawn on. Content arrives as data — hand-written for the
// built-in modules, written by the Claude API for new modules and for doubts —
// and is checked on the server (backend/app/services/board.py) before it gets here.

export type Axis = { label: string; unit?: string; max?: number };

/** A picture: `icon` names one of the board's SVG drawings (features/board/icons.tsx)
 *  and is drawn instead of `emoji` when both are given. */
export type Pic = { emoji?: string; icon?: string };

export type BoardVisual =
  /** A big picture and a heading: opens a part. */
  | ({ kind: "title"; title: string; subtitle?: string } & Pic)
  /** Ideas as cards, revealed one by one. */
  | { kind: "cards"; items: ({ title: string; text?: string } & Pic)[] }
  /** A chain of stages joined by arrows (a process, a cycle). */
  | { kind: "flow"; items: ({ label: string; text?: string } & Pic)[] }
  /** A worked example: the problem, then each step of the working, then the answer. */
  | ({ kind: "steps"; problem: string; steps: { text: string; work?: string }[]; answer?: string } & Pic)
  /** Things dropped one by one into one of two baskets (sorting, classification);
   *  then, optionally, a new thing whose basket is guessed. */
  | {
      kind: "sort";
      groups: ({ name: string } & Pic)[];
      items: ({ label: string; g: 0 | 1 } & Pic)[];
      predict?: { label: string; g: 0 | 1; note?: string } & Pic;
    }
  /** Two things side by side. */
  | { kind: "compare"; left: CompareSide; right: CompareSide }
  /** Data points on a graph; a fitted line or boundary; a new case predicted. Axes run 0 to `max` (10 by default). */
  | {
      kind: "scatter"; x: Axis; y: Axis;
      points: { x: number; y: number; g?: 0 | 1 }[];
      /** Names (and pictures) of the two groups, for sorting (classification). */
      groups?: ({ name: string } & Pic)[];
      fit?: { type: "line"; m: number; c: number } | { type: "threshold"; at: number };
      predict?: { x: number; y?: number; g?: 0 | 1; label?: string };
    }
  /** A bar chart; bars grow in one by one. */
  | { kind: "bars"; title?: string; cats: string[]; values: number[]; unit?: string }
  /** A number line with marks (and hops between values). */
  | { kind: "numberline"; min: number; max: number; step: number; marks: { value: number; label?: string }[]; hops?: [number, number][] }
  /** A table; rows appear one by one. */
  | { kind: "table"; head: string[]; rows: (string | number)[][] }
  /** A fraction bar: the whole, cut into parts, some shaded. */
  | { kind: "fraction"; parts: number; shade: number; label?: string }
  /** Equal groups of things (multiplication, sharing): groups fill in one by one, with a running total. */
  | { kind: "groups"; emoji: string; groups: number; each: number; label?: string }
  /** One big equation, built piece by piece; the last piece is the result. */
  | { kind: "equation"; parts: string[]; note?: string };

export type CompareSide = { title: string; points: string[] } & Pic;

/** One spoken sentence or two, and what the board shows while it is said.
 *  `step`: how much of the visual is revealed from here on (see stepsOf);
 *  `hl`: which item is in focus (index), or null for none. */
export type Beat = { say: string; step?: number; hl?: number | null };

/** `title`: a short heading shown at the top of the board for this scene. */
export type BoardScene = { visual: BoardVisual; beats: Beat[]; title?: string };

export type QuizItem = { q: string; a: string; d: string[]; why: string };

/** A module's "Start here" lesson: parts of narrated scenes, then a warm-up quiz. */
export type ModuleGuide = {
  title: string;
  summary: string;
  parts: { kicker?: string; title: string; scenes: BoardScene[] }[];
  quiz: QuizItem[];
};

/** How many reveal steps a visual has: everything is shown at this step. */
export function stepsOf(v: BoardVisual): number {
  switch (v.kind) {
    case "title": return 0;
    case "cards": case "flow": return v.items.length;
    case "steps": return v.steps.length + (v.answer ? 1 : 0);
    case "sort": return v.items.length + (v.predict ? 1 : 0);
    case "compare": return 2;
    case "scatter": return 1 + (v.fit ? 1 : 0) + (v.predict ? 1 : 0);
    case "bars": return v.values.length;
    case "numberline": return v.marks.length + (v.hops?.length ?? 0);
    case "table": return v.rows.length;
    case "fraction": return 2;
    case "groups": return v.groups;
    case "equation": return v.parts.length;
  }
}
