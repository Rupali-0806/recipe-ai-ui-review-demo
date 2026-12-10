// MathLab: the computational-graph practice that follows each interactive
// CT lesson. Every problem is one word problem (W1–W7) from the "Maths
// capsule question bank" PDF (Maths_54_Capsules_Question_Bank.pdf), and its
// graph is that problem's "computational route" from the PDF's answer key:
// given values -> operation or rule -> intermediate result -> answer.

/** A chart drawn beside the problem text, using the data printed in the PDF. */
export type Chart =
  | { kind: "bar"; categories: string[]; values: number[]; xLabel?: string; yLabel?: string }
  | { kind: "doubleBar"; categories: string[]; series: { name: string; values: number[] }[]; xLabel?: string; yLabel?: string }
  /** `symbols` counts symbols per row; 0.5 is a half symbol. */
  | { kind: "pictograph"; categories: string[]; symbols: number[]; key: string }
  /** `edges` has one more entry than `values` (class boundaries). */
  | { kind: "histogram"; edges: number[]; values: number[]; xLabel?: string; yLabel?: string }
  | { kind: "line"; xs: (string | number)[]; ys: number[]; xLabel?: string; yLabel?: string }
  /** `label` is shown in the legend exactly as written, e.g. "Sport: 50%". */
  | { kind: "pie"; slices: { label: string; value: number }[] }
  | { kind: "grid"; xMax: number; yMax: number; points: { x: number; y: number; label?: string }[]; xLabel?: string; yLabel?: string }
  | { kind: "table"; headers: string[]; rows: (string | number)[][] };

/** One operation node of the graph: inputs -> op -> output. */
export type Step = {
  /** Values feeding this operation, in reading order. A value equal to an
   *  earlier step's output is drawn as an edge from that step. */
  inputs: string[];
  /** The operation or rule, e.g. "÷", "×", "−", "+", "sort", "180 − angle". */
  op: string;
  output: string;
  /** Whether input order matters. Defaults to true for "−" and "÷", otherwise false. */
  ordered?: boolean;
  /** What the guiding voice says when this step starts: what the step does
   *  and why, in a student's words. Never states the step's result. */
  say: string;
};

export type MathLabProblem = {
  /** "W1" … "W7", matching the PDF. */
  id: string;
  /** The problem statement, word for word from the PDF. */
  text: string;
  chart?: Chart;
  steps: Step[];
  /** The final answer with units, as in the PDF's answer key. */
  answer: string;
  /** Plausible wrong final answers (common mistakes), 2–3 of them. */
  answerDistractors: string[];
  /** Plausible wrong values or operations for the chip tray, 2–4 of them. */
  distractors: string[];
};

export type MathLabSet = {
  /** Lesson id, e.g. "G5-FR-01". */
  capsuleId: string;
  title: string;
  problems: MathLabProblem[];
};
