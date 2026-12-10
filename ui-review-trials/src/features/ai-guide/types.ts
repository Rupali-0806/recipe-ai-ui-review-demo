// The teacher's script for one AI Explorer module: what Rai, the guide, tells
// a Grade 6–8 student before and while they play. Written per module (see
// content/*.ts) from that module's own data in public/tools/ai-explorer/
// activities.js — its inputs, labels, rule (`truth`/`measure`) and controls —
// so every explanation matches what the game actually does.

export type AIModuleGuide = {
  id: string;
  /** What the experiment is really asking, as one question a student could ask aloud. */
  question: string;
  /** The story in two or three short sentences: who, what, where. */
  story: string;
  /** "C" (classification) or "R" (regression) — must match the module's tile. */
  type: "C" | "R";
  /** Why it is C or R, pointing at what the answer looks like (a group vs a number). */
  typeWhy: string;
  /** How one try becomes one piece of data: what is changed, what is recorded. */
  dataCollection: string;
  /** The inputs (what we change or measure) in the student's words. */
  inputs: string;
  /** What we find out each time: the label (C) or the number (R). */
  output: string;
  /** The pattern the AI looks for in the dots — true to the module's rule. */
  pattern: string;
  /** Where real AI does something like this. */
  realWorld: string;
  /** How to play this module, 3–5 short steps naming its real buttons/controls. */
  howToPlay: string[];
  /** What to think about before guessing the new case. Never the answer. */
  predictTip: string;
  /** The closing line: the one idea to remember. */
  wrapUp: string;
  /** Hand-polished "Meet the experiment" lines, one per part of the intro film (see IntroRole in lesson.ts).
   *  Optional: without it, or if it disagrees with the tries the game shows, the intro is built from the fields above. */
  intro?: { role: string; say: string }[];
};
