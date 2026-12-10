// Rai's lesson for one AI Explorer activity, taught step by step like a
// teacher: what data collection is, how to collect one data point, what data
// is, whether this is classification or regression and why, plotting the data
// points, fitting a line or drawing a boundary, then predicting.
//
// The lesson is a list of beats. Each beat is a few short sentences Rai says
// one at a time, the part of the game it points at while talking (`at`),
// whether the game waits while Rai explains (`lock`), and what it points at
// afterwards for the student's turn (`then`). Which beats are due depends on
// where the student is in the game — the state the tool posts to this page
// (see broadcast() in backend/protected_tools/ai-explorer/explorer.js). The words come
// from the activity's teacher script, so they name its own inputs and groups.
import { AGENT } from "@/features/agent/agent";
import type { AIModuleGuide } from "./types";

export type ExplorerState = {
  home: boolean;
  introSession?: number;
  id?: string;
  phase?: string;
  tries?: number;
  trials?: number;
  awaitingLabel?: boolean;
  running?: boolean;
  attempts?: number;
  good?: boolean | null;
  predicted?: boolean;
  kind?: "class" | "number" | "pattern";
  tool?: string;
  action?: string;
  xLabel?: string;
  yLabel?: string;
  labels?: string[] | null;
  controls?: string[];
  xUnit?: string;
  yUnit?: string;
  /** The table has a column for the y value (it's an input or a measurement, not unused). */
  showY?: boolean;
  /** The data table: every try, as shown (x, y) and on the game's 0–10 scale (nx, ny) for finding near neighbours. */
  records?: DataPoint[];
  /** The brand-new example to predict. */
  newCase?: { x: number; y: number | null; nx: number; ny: number | null } | null;
  /** The student's guess and the real answer, as shown (a number or a group name), once revealed. */
  guess?: string | null;
  actual?: string | null;
  close?: boolean | null;
  /** Focused experiments: the example Rio works out before the student predicts, with the answer the student's own shape gives. */
  demo?: { x: number; y: number | null; answer: string; shape: string; inside: boolean | null } | null;
  /** Letting go of a slider records a data point (no button to press); false for the experiments that step through values. */
  auto?: boolean;
  /** The intro: two example tries the game worked out from the experiment's own rule (never recorded), as shown. */
  intro?: { trials: { x: string; y: string | null; label: string | null }[] } | null;
  /** Target board · Grade 6–10: the grade, and what its added stages show (explorer.js gradeInfo). */
  grade?: number | null;
  tg?: GradeInfo | null;
};

export type GradeInfo = {
  /** The model this experiment learns: a circle (Target board), a straight border (Rocket to orbit) or a line through
   *  the points (Burning candle, a number), and that number's unit. */
  kind?: "circle" | "border" | "fit";
  unit?: string;
  trained: boolean;
  frozen: boolean;
  playing: boolean;
  /** Training has been started (Play / Run). */
  ran?: boolean;
  trainSize: number;
  /** Updates made so far (0 before the first). */
  step: number;
  /** The example being explained. Sorting: the computer's guess, the real answer, its Score number (0–1), the right
   *  number and the error. A number: x, the line's prediction, the measured value, the error, and whether the real
   *  value is above the line. */
  example?: { says?: string | null; real: string | number | null; prob?: number; target?: number; error: number; right?: boolean; x?: number; pred?: number; up?: boolean };
  /** The last update: the circle grew / moved toward the point; the border moved toward the right answer; the line moved up. */
  nudge?: { grew?: boolean; toward?: boolean; up?: boolean };
  /** The average error right now (after the first update): all the errors added up, how many, and the average. */
  avg?: { sum: number; n: number; value: number };
  /** The average error over the training data, before training and after the last round. */
  errorStart?: number;
  errorEnd?: number;
  /** Once training has stopped: how many rounds it took, and whether every training point is on its right side. */
  rounds?: number;
  allRight?: boolean;
  /** Grade 9: checking data collected so far (testCount is how many are needed), whether it can be checked yet,
   *  and the group still missing among it (both groups must be there when sorting). */
  collected?: number;
  checkReady?: boolean;
  missing?: string | null;
  split?: { train: number; test: number };
  /** On the case just predicted. Sorting: the model's group and the error (0 match, 1 mismatch). A number: x, the
   *  line's prediction, the real value and the distance between them. */
  model?: string | null;
  error?: 0 | 1;
  numError?: { x: number; pred: number; real: number; error: number };
  testCount?: number;
  /** The data to test on includes both groups. */
  testBoth?: boolean;
  /** Once tested. Sorting: right of total, the percentage, and [right, total] for each group. A number: how many,
   *  the errors added up, and their average. */
  test?: { right?: number; total: number; percent?: number; score?: [number, number]; miss?: [number, number]; average?: number; sum?: number };
  /** While fitting by hand: the shape's equation (a circle's centre and radius; a line's slope and where it crosses
   *  the y-axis), in the experiment's units. */
  eq?: { type: "circle"; cx: number; cy: number; r: number } | { type: "line"; m: number; c: number };
};

export type DataPoint = { id: number; x: number; y: number; nx: number; ny: number; label: string | null };

/** Parts of the game Rai can point at (matching .ae-guide-at-* in explorer.css). */
export type Target = "inputx" | "inputy" | "start" | "scene" | "controls" | "action" | "label" | "table" | "transform" | "graph" | "tools" | "check" | "predict" | "answer" | "reveal" | "continue";

export type Beat = {
  id: string;
  lines: string[];
  at?: Target;
  /** Hold the game while Rai explains, so the student hears it before acting. */
  lock?: boolean;
  /** What to point at once Rai has finished, for the student's turn. */
  then?: Target;
  /** Rows of the data table to highlight (try numbers) while this beat plays and afterwards. */
  rows?: number[];
  /** Still worth saying? Checked just before the beat plays, so a stale beat is dropped. */
  valid?: (s: ExplorerState) => boolean;
  /** Focused experiments: what the game demonstrates while each line is said (explorer.js runDemo), by line. */
  cues?: (string | null)[];
  /** Intro film: what the picture shows while this beat is said (explorer.js introCue). */
  role?: IntroRole;
};

/** The parts of the "Meet the experiment" film every experiment follows, in order. */
export type IntroRole = "scene" | "controls" | "trial0" | "trial1" | "record" | "question" | "go";

/** The game's path, for the progress bar. */
export const STAGES = ["Collect data", "Classify or regress", "Plot", "Fit", "Predict"] as const;

/** Every AI Explorer experiment gets the focused experience: a "Meet the experiment" film, explanations between
 *  stages, Rio's demonstrations and the graph from zero (the four first ones, candle, charge, target and rocket,
 *  keep their hand-drawn films and hand-written intros; the rest are built from their own statement). */
export const isFocusedExperiment = (id?: string) => !!id;

const COLLECT = ["simulate", "collect"];

/** "A. B? C!" → ["A.", "B?", "C!"] — Rai says one sentence at a time. */
export function sentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g) ?? []).map((s) => s.trim()).filter(Boolean);
}
const lower = (s: string) => s.replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase());
const noStop = (s: string) => s.trim().replace(/[.!]+$/, "");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Target board · Grade 6–10: each grade's path. Higher grades keep every lower grade's stages and add their own. */
const GRADE_STAGES: Record<number, readonly string[]> = {
  6: ["Collect data", "Classify", "Plot", "Fit", "Predict"],
  7: ["Collect data", "Classify", "Plot", "Fit", "Predict", "Error"],
  8: ["Collect data", "Classify", "Plot", "Fit", "Predict", "Error", "Accuracy"],
  9: ["Collect data", "Classify", "Plot", "Fit", "Learn", "Accuracy", "Predict"],
  10: ["Collect data", "Classify", "Plot", "Fit", "Split", "Train", "Test", "Predict"],
};
const GRADE_PHASE: Record<string, string> = { transform: "Plot", split: "Split", explore: "Fit", evaluate: "Fit", predict: "Predict", reveal: "Predict", error: "Error" };
const gradePhase = (grade: number, phase: string) =>
  phase === "train" ? (grade === 10 ? "Train" : "Learn") : phase === "testset" ? (grade === 10 ? "Test" : "Accuracy") : GRADE_PHASE[phase] ?? "";

export const stagesFor = (id?: string, grade?: number | null): readonly string[] =>
  grade && GRADE_STAGES[grade] ? GRADE_STAGES[grade] : id === "target-copy" ? ["Collect data", "Class balance", "Plot", "Fit boundary", "Predict"] : STAGES;

/** Which stage of STAGES the student is on. */
export function stageOf(s: ExplorerState | null): number {
  if (!s || s.home || !s.phase || (isFocusedExperiment(s.id) && s.phase === "intro")) return 0;
  if (s.grade && GRADE_STAGES[s.grade]) {
    const stages = GRADE_STAGES[s.grade];
    if (COLLECT.includes(s.phase)) return (s.tries ?? 0) >= (s.trials ?? Infinity) ? 1 : 0;
    if (s.phase === "complete") return stages.length - 1;
    return Math.max(0, stages.indexOf(gradePhase(s.grade, s.phase)));
  }
  if (COLLECT.includes(s.phase)) return (s.tries ?? 0) >= (s.trials ?? Infinity) ? 1 : 0;
  if (s.id === "target-copy" && s.phase === "balance") return 1;
  if (s.phase === "transform") return 2;
  if (s.phase === "explore" || s.phase === "evaluate") return 3;
  return 4;
}

/** Every beat that is due at this moment of the game, in teaching order. The runner plays each id once. */
export function dueBeats(g: AIModuleGuide, s: ExplorerState): Beat[] {
  if (s.home || !s.phase) return [];
  if (s.id === "target-copy") return targetCopyBeats(g, s);
  const focused = isFocusedExperiment(s.id);
  if (focused && s.phase === "intro") return prerequisiteBeats(s.id!, g, s);
  const isC = g.type === "C";
  const kind = isC ? "classification" : "regression";
  const tries = s.tries ?? 0, trials = s.trials ?? 0;
  const collecting = COLLECT.includes(s.phase);
  const action = s.action ?? "the action button";
  const controls = s.controls ?? [];
  const beats: Beat[] = [];
  const shape = boundaryWords(s.tool);

  // 1. Welcome and the question — only for a fresh start.
  if (collecting && tries === 0 && !s.awaitingLabel) {
    beats.push({ id: "welcome", at: "scene", lock: true, lines: [
      `Hi! I'm ${AGENT.name}, and I'll be your guide today.`,
      ...sentences(g.story),
      `Here is our big question. ${g.question}`,
      "Let's find the answer together, one step at a time.",
    ] });
    // 2. What data collection is.
    beats.push({ id: "collect-what", at: "scene", lock: true, lines: [
      "To answer a question like this, we first need to collect data.",
      "Collecting data means we try something, watch what happens, and write it down.",
      "Every try gives us one example.",
    ] });
    // 3. Inputs and output.
    beats.push({ id: "collect-io", at: "controls", lock: true, lines: [
      "In each try, there are things we can change. These are called the inputs.",
      `In this experiment, the inputs are ${lower(noStop(g.inputs))}.`,
      "After each try, we find out what happened. This is called the output.",
      isC ? `Here, the output is the group each try ends up in: ${noStop(g.output)}.` : `Here, the output is ${lower(noStop(g.output))}.`,
    ] });
    // 4. How to collect one data point, then the student's turn. (Grade games: Rio's hand shows it.)
    if (s.grade) beats.push(gradeCollectBeat(s, trials));
    else beats.push({ id: "collect-how", at: "controls", lock: true, then: s.auto ? "controls" : "action", lines: s.auto ? [
      "Let me show you how to collect data.",
      "Move a slider to the setting you want, then let go. Letting go records one data point.",
      "Each data point appears as a row in the table.",
      `Record ${trials} data points.`,
      "Here's a tip. Make every try different from the last one. Try some small settings, some in the middle, and some big ones.",
      "That way, your data points cover everything, and the pattern will be easier to see.",
      "Now it's your turn! Move a slider to record your first data point.",
    ] : [
      "Let me show you how to collect one example.",
      ...sentences(g.howToPlay[0] ?? ""),
      "Each example we collect becomes one data point.",
      "Here's a tip. Make every try different from the last one. Try some small settings, some in the middle, and some big ones.",
      "That way, your data points cover everything, and the pattern will be easier to see.",
      controls.length ? "Now it's your turn! Collect your first data point." : `Now it's your turn! Press ${action} to collect your first data point.`,
    ] });
  }

  // 5. Labelling — the first time the game asks the student what happened.
  if (collecting && s.awaitingLabel) {
    beats.push({ id: "label", at: "label", then: "label", valid: (n) => !!n.awaitingLabel, lines: [
      "Now, tell the computer what happened.",
      "Press the button that matches what you saw.",
      "Giving each example its correct answer is called labelling. An AI learns from labelled examples.",
    ] });
  }

  // 6. The first data point, then a short word after each new one.
  if (collecting && tries >= 1 && !s.awaitingLabel) {
    beats.push({ id: "point-1", at: "table", then: tries < trials ? "action" : undefined, lines: [
      "Well done! That's your first data point.",
      ...sentences(g.dataCollection).filter((l) => !/graph/i.test(l)),
      "Look at the table. Each row is one data point, and it shows exactly what we recorded.",
      `Let's collect ${trials - 1} more. Remember, make each one different!`,
    ] });
    if (tries > 1 && tries < trials) {
      const half = tries === Math.ceil(trials / 2);
      beats.push({ id: `point-${tries}`, then: "action", valid: (n) => n.tries === tries && !n.awaitingLabel, lines: half
        ? [`That's ${tries} data points. We're halfway there!`, "Notice how the result changes when you change the inputs. That change is the pattern we're looking for."]
        : [`That's ${tries} data points. ${trials - tries} more to go!`] });
    }
  }

  // 7. The data set is complete: what data is, then classification or regression.
  if (collecting && trials > 0 && tries >= trials && !s.awaitingLabel) {
    beats.push({ id: "data", at: "scene", lock: true, lines: [
      `Great job! You've collected ${trials} data points.`,
      "All of these data points together are called data.",
      "This is your data! An AI learns from data like this, just like you learn from examples.",
    ] });
    if (!s.grade) beats.push({ id: "kind", lock: true, lines: [
      "Now, let's think about what kind of problem this is.",
      "In AI, many problems are one of two kinds. Classification, or regression.",
      "Classification means sorting each example into a group.",
      "Regression means predicting a number, like a height, a distance, or a temperature.",
      `So, which one is this? This is a ${kind} problem.`,
      ...sentences(g.typeWhy),
    ] });
    beats.push({ id: "to-graph", at: "transform", then: "transform", lines: [
      "Next, let's put our data on a graph, so we can see the pattern.",
      "Press See my data.",
    ] });
  }

  // 8. Plotting.
  if (s.phase === "transform" || s.phase === "explore" || s.phase === "evaluate") {
    beats.push({ id: "plot", at: "graph", lock: true, lines: [
      "Watch closely! Each of your tries is becoming a data point on the graph.",
      ...(s.xLabel ? [`Going across, the graph shows ${lower(s.xLabel)}.`] : []),
      ...(s.yLabel ? [isC ? `Going up, it shows ${lower(s.yLabel)}.` : `Going up, it shows ${lower(s.yLabel)}. That's the number we found out.`] : []),
      isC
        ? `The colour and shape of each data point show its group: ${list((s.labels ?? []).map((l) => l))}.`
        : "So where a data point sits shows what we chose, and how high it is shows what we measured.",
      "Every data point is one of your tries, sitting in its own place on the graph.",
    ] });
  }

  // 9. Finding the pattern and fitting the line / drawing the boundary.
  if (s.phase === "explore" || s.phase === "evaluate") {
    const drawStep = g.howToPlay.find((h) => /draw|drag|move|line|cutoff|zone|loop|curve|wrap|size/i.test(h));
    if (focused) beats.push(fitDemoBeat(g, s, isC, shape));
    else beats.push({ id: "fit", at: "graph", lock: true, then: "tools", lines: [
      "Now, look at all the data points together. Can you see a pattern?",
      ...sentences(g.pattern),
      ...(isC ? [
        "To classify, we draw a boundary that separates the two groups.",
        "Everything on one side belongs to one group. Everything on the other side belongs to the other group.",
        shape.sentence,
        `Then, our ${shape.noun} can sort any new example into the right group.`,
      ] : [
        s.tool === "line" || s.tool === "trend" || !s.tool
          ? "For regression, we fit a line through the data points."
          : "For regression, we draw a line that follows the data points. Here, it can bend like a curve.",
        "A good fit passes close to as many data points as possible.",
        "Some points can be a little above it, and some a little below. That's okay!",
        "Then, our line can predict a number for any new example.",
      ]),
      ...(drawStep ? sentences(drawStep) : []),
      `When you think your ${isC ? shape.noun : "line"} fits, press Check.`,
    ] });
  }

  // 10. Checking the fit.
  if (s.phase === "evaluate" && (s.attempts ?? 0) > 0) {
    const n = s.attempts ?? 0;
    const same = (x: ExplorerState) => x.phase === "evaluate" && x.attempts === n;
    if (s.good && (s.grade ?? 0) >= 9) {
      // Grades 9–10: the student found the boundary; its equation, then they see a computer find the same one.
      const noun = isC ? shape.noun : "line";
      beats.push(cued({ id: `good-${n}`, then: "tools", valid: same }, [
        [`Wonderful! Your ${noun} fits the data.`, null],
        ...equationPairs(s),
        [`You found that ${noun} yourself, by looking at the points and moving it.`, null],
        ["But a computer can't see a graph. All it has are the numbers in your data.", null],
        [`So it starts with a guess: a ${noun} put anywhere. Then it checks that guess against your data points, one at a time.`, null],
        [`Each time the guess is off, it measures by how much, and moves the ${noun} a little. Again and again, until the ${noun} fits.`, null],
        [`Let's watch it find a ${noun} like yours.`, null],
        s.grade === 10 ? ["Press How does a machine do it.", "press:How does a machine do it"] : ["Press Let the computer learn.", "press:Let the computer learn"],
      ]));
    } else if (s.good && s.grade) {
      // Grades 6–8: the equation of the student's shape, then on to predicting.
      beats.push(cued({ id: `good-${n}`, then: "predict", valid: same }, [
        [`Wonderful! Your ${isC ? shape.noun : "line"} fits the data.`, null],
        ...equationPairs(s),
        ["Finding a rule that fits the examples is exactly what we call training an AI.", null],
        ["Now, let's use it to predict something new. Press Predict.", "press:Predict"],
      ]));
    } else if (s.good) {
      beats.push({ id: `good-${n}`, then: "predict", valid: same, lines: [
        `Wonderful! Your ${isC ? shape.noun : "line"} fits the data.`,
        "Finding a rule that fits the examples is exactly what we call training an AI.",
        "Now, let's use it to predict something new. Press Predict.",
      ] });
    } else if (n === 1) {
      beats.push({ id: `bad-${n}`, at: "graph", then: "tools", valid: same, lines: [
        isC ? `Almost! A few data points are on the wrong side of your ${shape.noun}.` : "Almost! Some data points are far away from your line.",
        "Look at the highlighted data points.",
        `Remember the pattern. ${sentences(g.pattern)[0] ?? ""}`,
        "Move it a little, then press Check again. Real AI also gets better step by step, just like this.",
      ] });
    } else {
      beats.push({ id: `bad-${n}`, at: "graph", then: "tools", valid: same, lines: [
        "Not quite yet. Look at the highlighted data points, move it a little more, then press Check.",
      ] });
    }
  }

  // 11. Predicting a new case: what we're finding, the nearest examples from the student's own table, then the steps.
  if (s.phase === "predict" && focused && s.demo && s.newCase) {
    beats.push(predictDemoBeat(s, isC));
  } else if (s.phase === "predict") {
    const p = predictionLesson(g, s, shape.noun);
    beats.push({ id: "predict", at: "table", then: "answer", rows: p.rows, lines: p.lines });
    if (s.predicted) {
      beats.push({ id: "predicted", then: "reveal", rows: p.rows, valid: (x) => x.phase === "predict" && !!x.predicted, lines: [
        "Good thinking! Now press Reveal to see what really happens.",
      ] });
    }
  }
  if (s.phase === "reveal") {
    const answer = isC ? "group" : lower(s.yLabel ?? "answer");
    const actual = s.actual == null ? null : isC ? s.actual : said(s.actual, s.yUnit);
    const guess = s.guess == null ? null : isC ? s.guess : said(s.guess, s.yUnit);
    beats.push({ id: "reveal", at: "table", then: "continue", lines: [
      "Let's compare your guess with what really happens.",
      ...(guess && actual ? [`You predicted ${guess}. The real ${answer} is ${actual}.`] : []),
      s.close === true
        ? (isC ? "You got it right! Your boundary learned the pattern from your data." : "That's very close! Your line learned the pattern from your data.")
        : s.close === false
          ? (isC ? "This time it's different, and that's okay. With more data points near this example, the boundary would get better." : "That's a bit different, and that's okay. With more data points, the line would get better at predicting.")
          : "If they match, your AI learned the pattern! If not, more data would help it learn.",
      s.grade === 7 || s.grade === 8 ? "Next, let's find out how wrong a prediction can be. Press Continue." : s.grade ? "Press Continue." : "Press Continue when you're ready.",
    ] });
  }
  if (s.phase === "complete") {
    // Grade copies: the real-world example is shown as a picture on the end screen (explorer.js gradeWorld) while Rio says it.
    if (s.grade) beats.push(cued({ id: "complete" }, [
      ...sentences(g.wrapUp).map((l): [string, string | null] => [l, null]),
      ...sentences(g.realWorld).map((l): [string, string | null] => [l, "point:world"]),
      [gradeWrap(s), null],
    ]));
    else beats.push({ id: "complete", lines: [
      ...sentences(g.wrapUp),
      ...sentences(g.realWorld),
      "You did it! You collected data, found the pattern, and made a prediction, just like a real AI.",
    ] });
  }
  if (s.grade) beats.push(...gradeBeats(s));
  if (focused) {
    // Explanations happen between stages, never as commentary during a student's turn.
    const out = beats.filter(b => !["welcome", "collect-what", "collect-io", "predicted"].includes(b.id) && !b.id.startsWith("point-")).map(b => ({
      ...b, lock: true,
      at: b.at ?? (b.id === "kind" ? "table" : b.then ?? "scene"),
    }));
    return s.grade ? out.map((b) => withHand(b, s)) : out;
  }
  return beats;
}

function prerequisiteBeats(id: string, g: AIModuleGuide, s: ExplorerState): Beat[] {
  const scripts: Record<string, string[]> = {
    target: [
      "Let's try hitting this target. The board stays fixed—we change where we aim.",
      "Across moves our aim left or right.",
      "Up moves our aim higher or lower. Together, these two settings choose where our throw lands.",
      "Let's try this combination. Across four, up five… it scores!",
      "Now a different combination… this one misses.",
      "One combination scored, and another missed. How can we find which combinations will hit the target?",
      "Let's find out! We'll try different positions and record what happens.",
    ],
    candle: [
      "Here's a candle that has just been lit. It starts at twenty centimetres tall.",
      "As time passes, the wax burns away and the candle gets shorter.",
      "After two hours, we check its height. After four hours, we check again. More time has passed, and less candle remains.",
      "So we'll keep track of two things: how long the candle has burned, and how tall it is.",
      "How tall will this candle be after eight hours? Can we work it out before waiting that long?",
      "Let's find out! We'll check its height at different times and look for a pattern.",
    ],
    charge: [
      "This phone's battery is empty. Let's plug it in and watch it charge.",
      "After ten minutes, the battery has reached about twenty-eight percent.",
      "It keeps filling, but notice what happens: charging is quick at first, then slows as the battery gets fuller.",
      "We'll keep track of how many minutes it has charged and the battery percentage.",
      "How full will it be after fifty minutes? Can earlier checks help us predict that?",
      "Let's find out! We'll check the battery at different times and record its charge.",
    ],
    rocket: [
      "Our mission is to get this rocket into orbit. Will it make it, or fall back?",
      "We can change two things: how much fuel it carries and how heavy the rocket is. Both are measured in tonnes.",
      "Let's launch with thirty tonnes of fuel and a thirty-tonne rocket… this combination falls back.",
      "Now let's try more fuel and a lighter rocket.",
      "This time, it reaches orbit!",
      "So the combination matters. How can we predict which fuel and weight combinations will reach orbit?",
      "Let's find out! We'll test different combinations and record each launch's result.",
    ],
  };
  // Grade 6–10 copies: after the first tries, what kind of answer we want, in pictures and words with no graph yet
  // (intro-film.js steps): one of two results, so a decision, not a number (classification), or a number (regression).
  // Nobody knows the boundary or pattern yet, and an AI can only learn it from data, so we collect some.
  // Grades 6–7 hear shorter, simpler sentences. Each line is one step of the film.
  if (s.grade) {
    const young = s.grade <= 7, ai = young ? "a computer" : "an AI";
    const learn = young ? "It has to learn from examples." : "It can only work it out by learning from data.";
    const grades: Record<string, string[]> = {
      target: [...scripts.target.slice(0, 5),
        young ? "Every throw has only two possible answers: Score, or Miss." : "Every throw ends one of two ways: a Score, or a Miss.",
        young ? "It's like a yes-or-no question. Did it score? The answer is a choice, not a number."
          : "So we're not working out a number, like how far the ball flew. We're making a decision: is it a Score or a Miss?",
        young ? "When a computer picks one group like this, we call it classification."
          : "When an AI makes a decision like this, choosing one of a few groups, it's called classification.",
        young ? "But where on the board do throws score? We don't know yet."
          : "But which throws will score? Somewhere on the board there's a boundary between the Scores and the Misses. We don't know where it is yet.",
        `${young ? "A computer" : "An AI"} doesn't know either. ${learn} So we throw lots of times, and write down what happened each time.`,
        "Let's collect that data and find out!",
      ],
      rocket: [...scripts.rocket.slice(0, 5),
        young ? "Every launch has only two possible answers: it falls back, or it reaches orbit." : "Every launch ends one of two ways: it falls back, or it reaches orbit.",
        young ? "It's like a yes-or-no question. Will it reach orbit? The answer is a choice, not a number."
          : "So we're not working out a number, like how high it flies. We're making a decision: will it reach orbit, yes or no?",
        young ? "When a computer picks one group like this, we call it classification."
          : "When an AI makes a decision like this, choosing one of a few groups, it's called classification.",
        `But which launches will reach orbit? We don't know yet, and ${ai} doesn't either. ${learn} So we launch lots of times, and write down each result.`,
        "Let's collect that data and find out!",
      ],
      candle: [...scripts.candle.slice(0, 4),
        "Our question is: how tall will the candle be after eight hours?",
        young ? "This answer isn't yes or no. It's a number, a height in centimetres."
          : "This time the answer isn't one of two choices, like yes or no. It's a number, like 12.5 centimetres.",
        young ? "When a computer predicts a number like this, we call it regression." : "When an AI predicts a number like this, it's called regression.",
        `How fast does the candle get shorter? We don't know yet, and ${ai} doesn't either. ${young ? "It has to learn from examples." : "It can only learn that pattern from data."} So let's measure the candle lots of times, and write down each height!`,
      ],
    };
    if (grades[id]) scripts[id] = grades[id];
  }
  if (!scripts[id]) return introBeats(g, s);
  return scripts[id].map((line, i) => ({ id: `intro-film-${i}`, lines: [line], lock: true }));
}

/** The "Meet the experiment" intro for an experiment without a hand-written one, built from its own statement
 *  (the guide's story and question) and two example tries the game worked out from the experiment's own rule,
 *  so what Rio says always matches what the picture shows. Same shape as the hand-written ones:
 *  the situation, what we change, two tries with different results, what we keep track of, the question, go. */
function introBeats(g: AIModuleGuide, s: ExplorerState): Beat[] {
  const drafted = introLines(g, s);
  // The module's own polished lines (guide.intro) are used while they say the same roles, and the same numbers in the
  // two tries, as the game works out; otherwise the generated lines above stand.
  const numbers = (t: string): string[] => t.match(/\d+(?:\.\d+)?/g) ?? [];
  const polished = g.intro;
  const agrees = !!polished && polished.length === drafted.length && polished.every((l, i) =>
    l.role === drafted[i].role && !!l.say?.trim() && (!l.role.startsWith("trial") || numbers(drafted[i].say).every((n) => numbers(l.say).includes(n))));
  const lines = agrees ? polished!.map((l) => ({ role: l.role as IntroRole, say: l.say })) : drafted;
  return lines.map((l, i) => ({ id: `intro-film-${i}`, lines: [l.say], lock: true, role: l.role }));
}

function introLines(g: AIModuleGuide, s: ExplorerState): { say: string; role: IntroRole }[] {
  const isC = g.type === "C";
  const controls = (s.controls ?? []).map(lower);
  const X = phrase(s.xLabel, s.xUnit), Y = phrase(s.yLabel, s.yUnit);
  const groups = s.labels ?? [];
  const trials = s.intro?.trials ?? [];
  // "distance 2 metres", "strength 4", "8 minutes", "1 link": one input value as it is said aloud.
  const value = (P: ReturnType<typeof phrase>, label: string | undefined, unit: string | undefined, v: number | string) => {
    if (/s$/i.test(label ?? "") && !unit) return `${v} ${Number(v) === 1 ? P.name.replace(/s$/i, "") : P.name}`;
    return `${P.name} ${said(v, unit ?? "")}`;
  };
  const trial = (t: { x: string; y: string | null }) => controls.length > 1 && t.y != null
    ? `${value(X, s.xLabel, s.xUnit, t.x)} and ${value(Y, s.yLabel, s.yUnit, t.y)}`
    : value(X, s.xLabel, s.xUnit, t.x);
  const result = (t: { y: string | null; label: string | null }) =>
    isC ? `the result is ${t.label ?? "recorded"}.` : `the ${Y.name} is ${said(t.y ?? "", s.yUnit)}.`;
  // The story, without its closing "Let's find out…" (the last line of the intro says that).
  const story = sentences(g.story).filter((x) => !/^let['’]?s (find out|see|discover|explore)/i.test(x)).slice(0, 3).join(" ");
  const kept = isC && groups.length > 1 ? `Each time, we record the result: ${groups[0]} or ${groups[1]}.` : `Each time, we measure the ${Y.name}.`;

  const out: { say: string; role: IntroRole }[] = [];
  out.push({ role: "scene", say: story });
  out.push({ role: "controls", say: `${controls.length > 1
    ? `We can change two things: ${controls[0]} and ${controls[1]}.`
    : controls.length === 1 ? `We can change one thing: ${controls[0]}.` : `Each time, we change the ${X.name}.`} ${kept}` });
  if (trials[0]) out.push({ role: "trial0", say: `Let's try ${trial(trials[0])}. ${cap(result(trials[0]))}` });
  if (trials[1]) out.push({ role: "trial1", say: `Now let's try ${trial(trials[1])}. This time, ${result(trials[1])}` });
  out.push({ role: "record", say: isC
    ? `So we'll keep track of ${list(controls.length ? controls : [X.name])} and the result of each try.`
    : `So we'll keep track of the ${X.name} and the ${Y.name}.` });
  out.push({ role: "question", say: g.question });
  out.push({ role: "go", say: "Let's find out! We'll try different settings and record what happens." });
  return out.filter((l) => l.say.trim());
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Builds a beat from [line, demo cue] pairs. */
function cued(beat: Omit<Beat, "lines" | "cues">, pairs: [string, string | null][]): Beat {
  return { ...beat, lines: pairs.map(([l]) => l), cues: pairs.map(([, c]) => c) };
}

/** Focused experiments: the pattern, then Rio shows every control on the graph before the student fits. */
function fitDemoBeat(g: AIModuleGuide, s: ExplorerState, isC: boolean, shape: { sentence: string }): Beat {
  const explain: [string, null][] = [
    "Now, look at all the data points together. Can you see a pattern?",
    ...sentences(g.pattern),
    ...(isC
      ? ["To classify, we draw a boundary that separates the two groups.", shape.sentence]
      : [s.tool === "curve" ? "For regression, we draw a line that follows the data points. Here, it can bend like a curve." : "For regression, we fit a line through the data points.",
        "A good fit passes close to as many data points as possible."]),
  ].map((l) => [l, null]);
  const undo: [string, string] = ["Undo takes back your last move, and Reset puts it back where it started.", "undo-reset"];
  const demo: Record<string, [string, string | null][]> = {
    line: [
      ["Let me show you how to move the line. Watch the glowing dot.", null],
      ["Drag the middle dot to slide the whole line up or down.", "line-move"],
      ["Drag the end dot to tilt the line.", "line-tilt"],
      ["Press Sides to swap which group belongs on which side of the line.", "sides"],
      ["You can also pick a circle or a square here, or press Draw and sketch your own shape.", "shapes"],
      undo,
      ["Now it's your turn. Move the line until it separates the two groups, then press Check.", "check"],
    ],
    trend: [
      ["Let me show you how to move the line. Watch the glowing dot.", null],
      ["Drag the middle dot to slide the whole line up or down.", "line-move"],
      ["Drag the end dot to tilt the line.", "line-tilt"],
      ["Or press Draw and sketch your own line.", "draw"],
      undo,
      ["Now it's your turn. Move the line so it passes close to your data points, then press Check.", "check"],
    ],
    closed: [
      ["Let me show you how to move the circle. Watch the glowing dot.", null],
      ["Drag the dot in the middle to move the whole circle.", "circle-move"],
      ["Drag the dot on its edge to make the circle bigger or smaller.", "circle-size"],
      ["You can also pick a line or a square here, or press Draw and sketch your own loop.", "shapes"],
      undo,
      [`Now it's your turn. Wrap the circle around the ${s.labels?.[0] ?? "first group's"} data points, then press Check.`, "check"],
    ],
    curve: [
      ["Let me show you how to shape the curve. Watch the glowing dots.", null],
      ["Drag the middle dot to bend the curve up or down.", "curve-bend"],
      ["Drag the end dots to move where the curve starts and finishes.", "curve-ends"],
      ["Or press Draw and sketch the curve yourself.", "draw"],
      undo,
      ["Now it's your turn. Bend the curve so it follows your data points, then press Check.", "check"],
    ],
  };
  return cued({ id: "fit", at: "graph", lock: true, then: "tools" }, [...explain, ...(demo[s.tool ?? ""] ?? [])]);
}

/** Focused experiments: Rio works out a different example (also a star) on the student's own shape, then hands over. */
function predictDemoBeat(s: ExplorerState, isC: boolean): Beat {
  const d = s.demo!, nc = s.newCase!, noun = d.shape;
  if (!isC) {
    const X = phrase(s.xLabel, s.xUnit);
    return cued({ id: "predict-demo", at: "graph", lock: true, then: "answer" }, [
      [`Before you try, let me show you how to read a prediction from your ${noun}.`, null],
      [`Here's an example we never tried: ${X.value(d.x)}.`, "pd-star"],
      [`Find ${X.value(d.x)} along the bottom, and go straight up to your ${noun}.`, "pd-up"],
      ["From that spot, look across to the side of the graph.", "pd-across"],
      [`Your ${noun} says about ${said(d.answer, s.yUnit)}. That's the prediction.`, "pd-answer"],
      ["Now it's your turn.", "pd-turn"],
      [`Do the same for the new star, ${X.value(nc.x)}, and type your answer.`, "pd-turn"],
    ]);
  }
  const describe = (x: number | string, y: number | string | null) =>
    (s.id === "target" || s.id === "target-copy") ? `It sits at ${x} across and ${y} up.`
      : s.id === "rocket" ? `It has ${x} tonnes of fuel, and the rocket weighs ${y} tonnes.`
        : `It has ${phrase(s.xLabel, s.xUnit).value(x)} and ${phrase(s.yLabel, s.yUnit).value(y ?? "")}.`;
  const closed = d.inside != null;
  return cued({ id: "predict-demo", at: "graph", lock: true, then: "answer" }, [
    [`Before you try, let me show you how to use your ${noun} to make a prediction.`, null],
    ["Here's an example we never tried, marked with a star.", "pd-star"],
    [describe(d.x, d.y), "pd-star"],
    [closed ? `Look at whether the star is inside or outside your ${noun}.` : `Look at which side of your ${noun} the star is on.`, "pd-side"],
    [closed ? `It's ${d.inside ? "inside" : "outside"}, so your ${noun} says ${d.answer}.` : `That side is ${d.answer}, so the prediction is ${d.answer}.`, "pd-answer"],
    ["Now it's your turn.", "pd-turn"],
    [`Find the new star, and choose the group your ${noun} gives it.`, "pd-turn"],
  ]);
}

/** Keep the arrow on the component named by the current sentence. */
export function focusedTarget(line: string, fallback?: Target): Target | undefined {
  if (/press (?:Start collecting data)/i.test(line)) return "start";
  if (/press See my data/i.test(line)) return "transform";
  if (/press Check/i.test(line)) return "check";
  if (/press Predict/i.test(line)) return "predict";
  if (/press Reveal/i.test(line)) return "reveal";
  if (/press Continue/i.test(line)) return "continue";
  if (/type.*box|choose the group/i.test(line)) return "answer";
  if (/graph|star|step (?:one|two|three)/i.test(line)) return "graph";
  if (/table|row|in try \d/i.test(line)) return "table";
  return fallback;
}

function boundaryWords(tool?: string): { noun: string; sentence: string } {
  switch (tool) {
    case "threshold": return { noun: "cutoff", sentence: "Here, our boundary is a cutoff. It splits the graph into a left side and a right side." };
    case "zone": return { noun: "box", sentence: "Here, our boundary is a box. Data points inside the box are one group, and data points outside are the other." };
    case "closed": return { noun: "loop", sentence: "Here, our boundary is a loop. Data points inside the loop are one group, and data points outside are the other." };
    case "curve": return { noun: "curve", sentence: "Here, our boundary is a curve that can bend around the data points." };
    default: return { noun: "line", sentence: "Here, our boundary is a straight line." };
  }
}

// Units as Rai should say them ("5 °C" reads badly; "5 degrees Celsius" doesn't).
const UNIT_WORDS: Record<string, string> = {
  cm: "centimetres", m: "metres", km: "kilometres", "°C": "degrees Celsius", h: "hours", min: "minutes", s: "seconds",
  "%": "percent", g: "grams", kg: "kilograms", t: "tonnes", ml: "millilitres", "km/h": "kilometres per hour",
  "/min": "per minute", "/10": "out of 10", AU: "A U",
};
/** A value with its unit, the way it's said aloud: "6.5 metres", "20 dollars", "7". */
export function said(v: number | string, unit = "") {
  if (!unit) return String(v);
  if (unit === "$") return `${v} ${Number(v) === 1 ? "dollar" : "dollars"}`;
  const word = UNIT_WORDS[unit] ?? unit;
  // "1 metre", "1 degree Celsius", "1 kilometre per hour" (the first word loses its s when the value is exactly one).
  return `${v} ${Number(v) === 1 ? word.replace(/^(\S+?)s(?=\s|$)/, "$1") : word}`;
}

/** How to say an input value in a sentence: "8 minutes" for a count ("Minutes", "Weeks"), else "a time of 8 hours". */
function phrase(label: string | undefined, unit: string | undefined) {
  const name = lower(label ?? "input");
  const count = !unit && /^[A-Za-z]+s$/.test(label ?? "");
  return {
    name,
    /** "8 minutes" / "8 hours" / "a room light of 8" */
    value: (v: number | string) => (count ? `${v} ${name}` : unit ? said(v, unit) : `a ${name} of ${v}`),
    /** "at 8 minutes" / "with a time of 8 hours" */
    at: (v: number | string) => (count ? `at ${v} ${name}` : `with a ${name} of ${said(v, unit)}`),
  };
}

/** The prediction, taught with the student's own data: the two collected data points nearest the new example. */
function predictionLesson(g: AIModuleGuide, s: ExplorerState, noun: string): { lines: string[]; rows: number[] } {
  const isC = g.type === "C";
  const nc = s.newCase;
  const recs = s.records ?? [];
  const X = phrase(s.xLabel, s.xUnit), Y = phrase(s.yLabel, s.yUnit);
  const yName = lower(s.yLabel ?? "answer");
  const twoInputs = isC && (s.controls?.length ?? 0) >= 2 && nc?.ny != null;
  if (!nc || recs.length === 0) {
    return { rows: [], lines: [
      "Here's a brand-new example that the AI has never seen before.",
      ...sentences(g.predictTip),
      isC ? "Choose the group you think it belongs to." : "Type the number you think it will be.",
    ] };
  }
  const dist = (r: DataPoint) => (twoInputs ? Math.hypot(r.nx - nc.nx, r.ny - (nc.ny ?? 0)) : Math.abs(r.nx - nc.nx));
  const near = [...recs].sort((a, b) => dist(a) - dist(b)).slice(0, 2).sort((a, b) => a.nx - b.nx);
  const where = (x: number | string, y: number | string | null) => (twoInputs && y != null ? `${X.at(x)}, and ${Y.at(y).replace(/^with /, "")}` : X.at(x));
  const lines: string[] = ["Now, let's make a prediction."];
  // The student already tried exactly this example: that row is the best clue there is.
  const same = recs.find((r) => Math.abs(r.nx - nc.nx) < 1e-6 && (!twoInputs || Math.abs(r.ny - (nc.ny ?? 0)) < 1e-6));
  if (same) {
    return { rows: [same.id], lines: [...lines,
      isC ? `Here's what we're trying to find. We have an example, ${where(nc.x, nc.y)}, and we want to know which group it belongs to.`
        : `Here's what we're trying to find. Our example is ${X.at(nc.x).replace(/^with /, "")}, and we want to predict the ${yName}.`.replace("is a ", "has a "),
      "Look at the highlighted row in the table. You already tried this one!",
      isC ? `In try ${same.id}, the result was ${same.label}. That's a great clue.` : `In try ${same.id}, the ${yName} was ${said(same.y, s.yUnit)}. So our answer should be very close to that.`,
      "Let's check it with your graph too.",
      ...(isC
        ? ["Step one. Find the star on the graph.", `Step two. Check which side of your ${noun} the star is on.`, `Step three. The group on that side is your prediction.`, "Now, choose the group you think it belongs to."]
        : [`Step one. Find ${X.value(nc.x)} along the bottom of the graph.`, "Step two. Go straight up until you reach your line.", `Step three. From that spot, look across to the side, and read the ${yName}.`, "That number is your prediction. Type it in the box."]),
    ] };
  }

  if (isC) {
    const groups = (s.labels ?? []).join(", or ");
    lines.push(
      `Here's what we're trying to find. We have a new example, ${where(nc.x, nc.y)}.`,
      `We want to know which group it belongs to: ${groups}.`,
      "We never tried this example, so it isn't in our table yet. It's the star on the graph.",
      "Let's use the data points we already collected to help us. I've highlighted the ones closest to the new example in the table.",
      ...near.map((r) => `In try ${r.id}, ${where(r.x, r.y)}, the result was ${r.label}.`),
      near.length > 1 && near[0].label === near[1].label
        ? `Both of these close examples were ${near[0].label}. That's a good clue!`
        : "These close examples are in different groups, so we need our boundary to decide.",
      "Here are the steps.",
      "Step one. Find the star on the graph.",
      `Step two. Check which side of your ${noun} the star is on.`,
      `Step three. The group on that side of your ${noun} is your prediction.`,
      "Now, choose the group you think it belongs to.",
    );
  } else {
    lines.push(
      `Here's what we're trying to find. Our new example is ${X.at(nc.x).replace(/^with /, "")}.`.replace("is a ", "has a "),
      `We want to predict the ${yName}.`,
      "We never tried this example, so it isn't in our table yet.",
      "Let's use the data points we already collected to help us. I've highlighted the ones closest to the new example in the table.",
      ...near.map((r) => `In try ${r.id}, ${X.at(r.x)}, the ${yName} was ${said(r.y, s.yUnit)}.`),
    );
    if (near.length > 1) {
      const [a, b] = near;
      const dir = b.y > a.y ? "goes up" : b.y < a.y ? "goes down" : "stays the same";
      lines.push(`So, going from ${X.value(a.x)} to ${X.value(b.x)}, the ${yName} ${dir}${dir === "stays the same" ? "" : `, from ${said(a.y, s.yUnit)} to ${said(b.y, s.yUnit)}`}.`);
      const maxX = Math.max(...recs.map((r) => r.nx)), minX = Math.min(...recs.map((r) => r.nx));
      lines.push(nc.nx > maxX
        ? `Our new example, ${X.value(nc.x)}, is a little further along than any try we made. So we follow the same pattern a little further.`
        : nc.nx < minX
          ? `Our new example, ${X.value(nc.x)}, comes before every try we made. So we follow the pattern back a little.`
          : `Our new example, ${X.value(nc.x)}, sits between our tries. So the answer should be close to these values.`);
    }
    lines.push(
      "Here are the steps to find the answer.",
      `Step one. Find ${X.value(nc.x)} along the bottom of the graph.`,
      "Step two. Go straight up until you reach your line.",
      `Step three. From that spot, look across to the side of the graph, and read the ${yName}.`,
      "That number is your prediction. Type it in the box.",
    );
  }
  return { lines, rows: near.map((r) => r.id) };
}


/** The lab variant keeps guidance at transitions and stays quiet during collection. */
function targetCopyBeats(g: AIModuleGuide, s: ExplorerState): Beat[] {
  if (s.phase === "intro") return introBeats(g, s);
  const tries = s.tries ?? 0, trials = s.trials ?? 12;
  if (COLLECT.includes(s.phase ?? "")) {
    if (!tries) return [{ id: "lab-collect", lock: true, at: "controls", then: "action", lines: [
      "You have twelve throws to explore the scoring edge. Which positions would give you the most information?",
      "Across and Up set your position. Choose both, then press Record throw, or tap the board to record directly. Each row keeps the coordinates and the result."
    ] }];
    if (tries >= trials) return [{ id: "lab-data-ready", lock: true, then: "transform", lines: [
      "You have enough examples to begin. Before fitting a boundary, let's check which classes your data contains.",
      "Press Review class balance. You can collect more examples after the review."
    ] }];
    return [];
  }
  if (s.phase === "balance") {
    const rows = s.records ?? [], scores = rows.filter(p => p.label === "Score").length, misses = rows.length - scores;
    const majority = scores >= misses ? "Score" : "Miss";
    const percent = rows.length ? Math.round(Math.max(scores, misses) / rows.length * 100) : 0;
    return [{ id: `lab-balance-${rows.length}`, lock: true, then: "tools", lines: [
      `Always guessing ${majority} gets ${percent} percent right on your throws. How could a rule do that without even looking at the board?`,
      "When one class has many more examples, we call it class imbalance. Look at your map as well as the counts. Which parts of the edge have you tested?",
      scores && misses ? "You can add a throw where the evidence looks thin, or try fitting your rule." : "One class is missing. Let’s sample that part of the board before we fit a rule."
    ] }];
  }
  const beats: Beat[] = [];
  if (["transform", "explore", "evaluate"].includes(s.phase ?? "")) beats.push({id:"plot",lock:true,at:"graph",lines:[
    "Each row is now a point on the graph. Across is horizontal and Up is vertical.",
    "Circles mark Score examples. Diamonds mark Miss examples. Predicting one of these groups is called classification.",

  ]});
  if (["explore", "evaluate"].includes(s.phase ?? "")) {
    beats.push(cued({ id: "fit", at: "graph", lock: true, then: "tools" }, [
      ["Where would you put the boundary between Scores and Misses? Drag its centre to move it.", "circle-move"],
      ["The outer handle changes its size. Try your own boundary, then check which throws it gets right.", "circle-size"]
    ]));
  }
  if (s.phase === "evaluate" && (s.attempts ?? 0) > 0) beats.push({id:`lab-check-${s.attempts}`,lock:true,then:s.good?"predict":"tools",lines:[
    "Let’s look at the evidence on the right. How many Score examples and how many Miss examples did your boundary classify correctly?",
    "These are the examples we used to fit our boundary. Doing well on them is a useful start. Trying a new position will tell us something more.",
    s.good ? "Your boundary fits these collected examples. Press Predict to try it on a new position." : "Use both class counts to guide your next adjustment, then check again."
  ]});
  if (s.phase === "predict" && s.demo && s.newCase && !s.predicted) beats.push(predictDemoBeat(s,true));
  if (s.phase === "predict" && s.predicted) beats.push({id:"lab-reveal",lock:true,then:"reveal",lines:["You have made a prediction. Press Reveal to compare it with the actual result."]});
  if (s.phase === "reveal" && s.actual != null && !s.running) beats.push({id:"lab-result",lock:true,then:"continue",lines:[
    `You predicted ${s.guess}. The actual result is ${s.actual}.`,
    s.close ? "Your prediction matches this result. Let’s also compare it with the group your boundary suggests." : "Let’s compare your answer with the group the boundary suggests. We can check whether we read the boundary correctly, and whether the boundary fits this new result.",
    "One prediction cannot tell us how well the boundary works everywhere. We would test more new examples from both classes."
  ]});
  return beats;
}



/** Grade 6–10 copies (Target board, Rocket to orbit, Burning candle): what one example is called, and the shape the
 *  data makes, in each experiment. */
type GradeWords = { one: string; many: string; shape: string };
function gradeWords(s: ExplorerState): GradeWords {
  if (s.id === "rocket") return { one: "launch", many: "launches", shape: "line" };
  if (s.id === "candle") return { one: "measurement", many: "measurements", shape: "line" };
  return { one: "throw", many: "throws", shape: "circle" };
}
/** A number as Rio says it: "minus 1.4" rather than "-1.4". */
const spoken = (n: number) => (n < 0 ? `minus ${Math.abs(n)}` : String(n));

/** Grade 6–10 copies: Rio's last line, naming what this grade added. */
function gradeWrap(s: ExplorerState): string {
  const w = gradeWords(s), num = s.kind !== "class";
  return {
    6: "You did it! You collected data, found the pattern and made a prediction, just like a real AI.",
    7: "You did it! You made a prediction, and then found its error: how far it was from the truth.",
    8: num ? `You did it! You found the average error of your line: how far off it is, on average, over many ${w.many}.`
      : `You did it! You found the accuracy of your boundary: how often it is right over many ${w.many}.`,
    9: `You did it! You watched the computer learn a ${w.shape} from its own errors, then checked it on brand-new ${w.many}.`,
    10: "You ran the whole workflow, just like real AI engineers: collect the data, split it, train, test, and predict.",
  }[s.grade ?? 0] ?? "You did it! You collected data, found the pattern, and made a prediction, just like a real AI.";
}

/** Grade 6–10 copies: Rio's hand (explorer.js handCue). A sentence that says "Press X" gets a cue that has the hand
 *  press that button; beats that already show something (cued beats) keep their own cues. From Grade 9 the
 *  prediction is made with the computer's boundary or line, not the student's. */
function withHand(b: Beat, s: ExplorerState): Beat {
  const learned = (s.grade ?? 0) >= 9 && b.id === "predict-demo";
  const lines = learned ? b.lines.map((l) => l.replace(/\byour (loop|circle|boundary|line)\b/g, "the computer's $1")) : b.lines;
  if (b.cues) return { ...b, lines };
  const cues = lines.map(pressCue);
  return cues.some(Boolean) ? { ...b, lines, cues } : { ...b, lines };
}
function pressCue(line: string): string | null {
  const m = line.match(/\bpress ([A-Z][^.,!?]*?)(?=[.,!?]|\s+(?:to|and|when|or|so)\b|$)/i);
  return m ? `press:${m[1].trim()}` : null;
}

/** "Score" → "Scores", "Miss" → "Misses". */
const many = (w: string) => (/(s|x|ch|sh)$/i.test(w) ? `${w}es` : `${w}s`);

/** Grade 6–10 copies: how to collect a data point, shown by Rio's hand sliding the sliders themselves (not recorded),
 *  then what to collect: every kind of combination, not "good" tries, so the data covers everything. */
function gradeCollectBeat(s: ExplorerState, trials: number): Beat {
  const [g0, g1] = [s.labels?.[0] ?? "Score", s.labels?.[1] ?? "Miss"], across = s.xLabel ?? "Across", up = s.yLabel ?? "Up";
  const turn: [string, string | null] = [`Now it's your turn! Collect ${trials} data points.`, "point:controls"];
  if (s.id === "rocket") return cued({ id: "collect-how", at: "controls", lock: true, then: "controls" }, [
    ["Let me show you how to collect data. Watch my hand.", null],
    [`This is the ${across} slider. Sliding it changes how much fuel the rocket carries.`, "slide-x"],
    ["This is the Weight slider. Sliding it changes how heavy the rocket is.", "slide-y"],
    [`When you let go of a slider, the rocket launches. Look, this one ${g0 === "Falls back" ? "falls back" : `is a ${g0}`}!`, "throw"],
    ["Every launch is written down as a row in our table. One launch gives us one data point.", "row"],
    ["Here's something important. You don't have to build a rocket that reaches orbit!", null],
    ["Try lots of different combinations instead: a little fuel and a lot, light rockets and heavy ones. It's fine if they fall back.", null],
    [`The AI can only find the line between the groups if it sees both ${g0} and ${g1} launches, from all over the graph.`, null],
    turn,
  ]);
  if (s.id === "candle") return cued({ id: "collect-how", at: "controls", lock: true, then: "controls" }, [
    ["Let me show you how to collect data. Watch my hand.", null],
    [`This is the ${across} slider. Sliding it chooses how many hours the candle has burned.`, "slide-x"],
    ["When you let go of the slider, we measure the candle's height after that many hours. Look, here's the height.", "throw"],
    ["Every measurement is written down as a row in our table. One measurement gives us one data point.", "row"],
    ["Here's something important. Don't measure the same hour again and again.", null],
    ["Spread your hours out instead: some early, some in the middle, and some late.", null],
    ["The AI can only find the line well if it sees heights from all through the burn.", null],
    turn,
  ]);
  return cued({ id: "collect-how", at: "controls", lock: true, then: "controls" }, [
    ["Let me show you how to collect data. Watch my hand.", null],
    [`This is the ${across} slider. Sliding it moves our aim left and right.`, "slide-x"],
    [`This is the ${up} slider. Sliding it moves our aim up and down.`, "slide-y"],
    [`When you let go of a slider, the ball is thrown at the aim. Look, it's a ${g0}!`, "throw"],
    ["Every throw is written down as a row in our table. One throw gives us one data point.", "row"],
    ["Here's something important. You don't have to aim well, and you don't have to score!", null],
    ["Try lots of different combinations instead: some in the middle, some near the edge, and some far away. It's fine to miss.", null],
    [`The AI can only find where the circle is if it sees both ${many(g0)} and ${many(g1)}, from all over the board.`, null],
    turn,
  ]);
}

/** Grade 6–10 copies, after a good fit: the equation of the student's shape, read out and explained, while the hand
 *  points at it under Check (explorer.js gradeEquation). */
function equationPairs(s: ExplorerState): [string, string | null][] {
  const e = s.tg?.eq;
  if (!e) return [];
  if (e.type === "circle") return [
    ["Look at the equation of your circle, under Check.", "point:eq"],
    [`It says: x minus ${e.cx}, squared, plus y minus ${e.cy}, squared, equals ${e.r} squared.`, "point:eq"],
    ["x is how far across a point is, and y is how far up it is.", "point:eq"],
    [`The centre of your circle is at ${e.cx} across and ${e.cy} up. That's where those two numbers come from.`, "point:eq"],
    [`And every point on the circle is exactly ${e.r} away from the centre. That distance is called the radius.`, "point:eq"],
  ];
  const candle = s.id === "candle", c = e.c, sign = c < 0 ? "minus" : "plus";
  return [
    ["Look at the equation of your line, under Check.", "point:eq"],
    [`It says: y equals ${spoken(e.m)} times x, ${sign} ${Math.abs(c)}.`, "point:eq"],
    [candle ? "Here, x is the number of hours, and y is the candle's height in centimetres." : "Here, x is the fuel and y is the rocket's weight, both in tonnes.", "point:eq"],
    [candle
      ? `${spoken(e.m)} is the slope. Every hour, the height changes by ${spoken(e.m)} centimetres. It's below zero because the candle gets shorter.`
      : `${spoken(e.m)} is the slope. For every one more tonne of fuel, the line goes up by ${spoken(e.m)} tonnes.`, "point:eq"],
    [candle ? `And ${spoken(c)} is where the line crosses the y-axis: the height at zero hours, when the candle was just lit.` : `And ${spoken(c)} is where the line crosses the y-axis, when x is zero.`, "point:eq"],
  ];
}

/** Grade 6–10 copies: Rio teaching what each grade adds (explorer.js: split, train, error, testset), once each,
 *  between the student's turns, with the student's own numbers, in words a child who has never heard them can follow.
 *  Every action is shown by her hand, and every calculation is built in the panel as she says it (calc cues). */
function gradeBeats(s: ExplorerState): Beat[] {
  const grade = s.grade ?? 0, t = s.tg, beats: Beat[] = [];
  if (!t) return beats;
  const W = gradeWords(s), num = s.kind !== "class", u = t.unit ? ` ${t.unit === "cm" ? "centimetres" : t.unit}` : "";
  const L0 = s.labels?.[0] ?? "Score", L1 = s.labels?.[1] ?? "Miss";
  const machine = grade === 10 ? "machine" : "computer";
  const beat = (id: string, pairs: [string | null | false | undefined, string | null][]): Beat =>
    cued({ id, at: "graph", lock: true }, pairs.filter((p): p is [string, string | null] => !!p[0]));
  const whatError: [string, string | null][] = [
    [`Before we go on, what is an error? An error is how far a ${num ? "prediction" : "guess"} is from the truth.`, "point:error"],
    [`We measure it so we know how wrong the ${num ? "prediction" : "guess"} was, and so we know how much to fix.`, "point:error"],
  ];

  // Grade 10, after the student's own boundary: the data becomes training data and testing data.
  if (s.phase === "split" && t.split) beats.push(beat("tg-split", [
    [`Let's see how a machine finds a ${W.shape} like yours.`, "point:graph"],
    ["A machine learns from data. The data it learns from is called training data, because the machine is trained on it.", "point:trainset"],
    [`But we also want to know how well it predicts ${W.many} it has never seen.`, "point:hollow"],
    [`So we keep some of our ${W.many} aside${num ? "" : ", some from each group"}. These ${t.split.test} ${W.many} with a ring around them are the testing data.`, "point:hollow"],
    ["The machine never learns from them. We only use them at the end, to test it, like a surprise quiz.", "point:testset"],
    [`So, ${t.split.train} ${W.many} for training, and ${t.split.test} for testing.${num ? "" : ` Both have ${many(L0)} and ${many(L1)}.`}`, "point:trainset"],
    ["Press Teach the machine.", "press:Teach the machine"],
  ]));

  // Grades 9–10: one guess, one error and one update, explained slowly; then rounds and the average error.
  if (s.phase === "train" && t.step === 0 && !t.ran && t.example) {
    const e = t.example;
    const start: [string, string | null] = grade === 10
      ? [`The machine starts with a rough guess: this purple ${W.shape}. It will learn only from the training data.`, "point:model"]
      : [`Here's how a computer learns. It can't see the pattern like you can, so it starts with a rough guess: this purple ${W.shape}.`, "point:model"];
    if (num) {
      const real = Number(e.real), pred = e.pred ?? 0, hi = Math.max(real, pred), lo = Math.min(real, pred);
      beats.push(beat("tg-train-how", [
        start,
        [`Your line is the faint one. Let's see if it can find it too.`, "point:own"],
        [`First, it picks one measurement: ${e.x} hours. It has a gold ring on the graph.`, "point:throw"],
        [`Its line predicts a height of ${pred}${u}.`, "point:says"],
        [`But the real height was ${real}${u}.`, "point:real"],
        ...whatError,
        ["When we predict a number, the error is the distance between the real value and the prediction. Look, here it is on the graph.", "point:errbar"],
        ["So the error is the bigger number minus the smaller one.", "point:calc|calc:1"],
        [`That's ${hi} minus ${lo},`, "point:calc|calc:2"],
        [`which is ${e.error}${u}.`, "point:calc|calc:3"],
        [e.up ? "The real height is above the line, so the error tells the line to move up, toward the point." : "The real height is below the line, so the error tells the line to move down, toward the point.", "point:model"],
        ["Press One step, and watch the line change.", "press:One step"],
      ]));
    } else {
      const p = (e.prob ?? 0).toFixed(2), err = e.error.toFixed(2), target = e.target ?? 0;
      beats.push(beat("tg-train-how", [
        start,
        [`Your ${W.shape} is the faint one. Let's see if it can find it too.`, "point:own"],
        [`First, it picks one ${W.one}. This one, with the gold ring.`, "point:throw"],
        [`It guesses: ${e.says}.`, "point:says"],
        [`It also answers the question, ${L0}?, with a number from 0 to 1. 0 means no, and 1 means yes. Here, it says ${p}.`, "point:says"],
        [`Now we check the real answer. It was ${e.real}. So, ${L0}? ${target === 1 ? "Yes" : "No"}. The right number is ${target}.`, "point:real"],
        ...whatError,
        [`The error is the gap between the right number and its guess: ${target === 1 ? `1 minus ${p}` : `${p} minus 0`},`, "point:calc|calc:1"],
        [`which is ${err}.`, "point:calc|calc:2"],
        ["An error of 0 means exactly right, and 1 means completely wrong.", "point:calc|calc:3"],
        [e.error > 0.5 ? "So this guess was quite wrong." : "So this guess was nearly right.", "point:error"],
        [W.shape === "circle"
          ? target === 1
            ? `This throw is really a ${L0}, so the circle should cover it. The error tells the circle to grow and move toward it.`
            : `This throw is really a ${L1}, so the circle should leave it out. The error tells the circle to shrink and move away from it.`
          : `The real answer for this ${W.one} is ${e.real}, so the line should put it on the ${e.real} side. The error tells the line which way to move.`, "point:model"],
        [`Press One step, and watch the ${W.shape} change.`, "press:One step"],
      ]));
    }
  }
  if (s.phase === "train" && t.step === 1 && !t.ran && t.nudge) {
    const n = t.nudge, a = t.avg;
    beats.push(beat("tg-train-update", [
      [W.shape === "circle"
        ? `Did you see that? The circle ${n.grew ? "grew" : "shrank"} and moved ${n.toward ? "toward" : "away from"} the throw. The dashed circle shows where it was before.`
        : num ? `Did you see that? The line moved ${n.up ? "up" : "down"}, toward the point. The dashed line shows where it was before.`
          : `Did you see that? The line moved, so this ${W.one} is closer to its correct side. The dashed line shows where it was before.`, "point:model"],
      ["That was one error and one change. The change is called an update.", "point:nudge|calc:1"],
      ["How big is the change? It depends on the error. A big error makes a big change, and a small error makes only a small one.", "point:nudge"],
      [`The ${machine} does exactly the same with every ${W.one}, one by one: guess, check, find the error, update.`, "point:ring"],
      [`When it has used every one of the ${t.trainSize} ${W.many} once, that's called one round.`, "point:round|calc:2"],
      [grade === 10 && "In AI, one round is called an epoch.", "point:round"],
      [a && "To see how well it's doing, we find the average error.", "point:avg"],
      [a && `First we add up the errors of all ${a.n} ${W.many}.`, "point:avg|calc:3"],
      [a && `They add up to ${a.sum}${num ? u : ""}.`, "point:calc|calc:4"],
      [a && `Then we divide by how many there are: ${a.sum} divided by ${a.n}.`, "point:calc|calc:5"],
      [a && `So the average error right now is ${a.value}${num ? u : ""}.`, "point:calc|calc:6"],
      ["After every round, a chart will show the average error. Learning means it goes down.", null],
      ["We'll stop as soon as the error is low and stops going down.", null],
      grade === 10
        ? ["Press Run. The machine will train on all the training data, and then take its test, all by itself.", "press:Run"]
        : ["Press Play to watch it learn.", "press:Play"],
    ]));
  }
  if (s.phase === "train" && t.trained && t.rounds != null) beats.push(beat("tg-train-done", [
    [`The ${machine} stopped training after ${t.rounds} ${t.rounds === 1 ? "round" : "rounds"}${grade === 10 ? `, or ${t.rounds} ${t.rounds === 1 ? "epoch" : "epochs"}` : ""}. Why did it stop?`, "point:chart"],
    [t.errorStart != null && t.errorEnd != null ? `Look at the chart. The average error went down from ${t.errorStart} to ${t.errorEnd}${num ? u : ""}, and the last points are almost flat.` : "Look at the chart. The last points are almost flat.", "point:chart"],
    [num ? "Its line now passes very close to every measurement."
      : t.allRight ? `And every training ${W.one} is now on the correct side: ${many(L0)} on one side, ${many(L1)} on the other.` : `Almost every training ${W.one} is now on the correct side.`, "point:model"],
    [`More rounds would hardly change the ${W.shape}. So we stop here. Training longer would only waste time.`, "point:chart"],
    [`Look how close the ${machine}'s ${W.shape} is to yours. It found it just by checking its guesses against the data, again and again.`, "point:own"],
    grade === 10
      ? ["Now the machine stops changing. That's called freezing the model.", "freeze"]
      : ["Now we stop it from changing. That's called freezing the model. Press Freeze the model.", "press:Freeze the model"],
  ]));

  // Grades 7–8: one input–output pair, measured as an error.
  const next: [string, string | null] = grade === 8
    ? [`But one ${W.one} tells us about one ${W.one} only. Press Check more ${W.many}.`, `press:Check more ${W.many}`]
    : ["Press Finish.", "press:Finish"];
  if (s.phase === "error" && num && t.numError) {
    const e = t.numError, hi = Math.max(e.real, e.pred), lo = Math.min(e.real, e.pred);
    beats.push(beat("tg-error", [
      ["Let's look closely at this new measurement again.", "point:errbar"],
      [`Your line predicted ${e.pred}${u}.`, "point:says"],
      [`The real height was ${e.real}${u}.`, "point:real"],
      ["What is an error? It's how far a prediction is from the truth. We measure it to know how wrong a prediction is.", "point:big"],
      ["When we predict a number, the error is the distance between the real value and the prediction. You can see it on the graph.", "point:errbar"],
      ["So the error is the bigger number minus the smaller one.", "point:calc|calc:1"],
      [`That's ${hi} minus ${lo},`, "point:calc|calc:2"],
      [`which is ${e.error}${u}.`, "point:calc|calc:3"],
      next,
    ]));
  }
  if (s.phase === "error" && !num && t.model != null && t.error != null) beats.push(beat("tg-error", [
    [`Let's look closely at this ${W.one} again.`, "point:errstar"],
    [`Our boundary predicted ${t.model}.`, "point:says"],
    [`The real answer was ${s.actual}.`, "point:real"],
    ["What is an error? It's how far a prediction is from the truth. We measure it to know how wrong a prediction is.", "point:big"],
    ["When we sort things into groups, the error is simple: zero if the prediction is right, and one if it is wrong.", "point:big"],
    [t.error === 0 ? "They match, so the error is zero." : "They don't match, so the error is one.", "point:big"],
    next,
  ]));

  // Grade 8+: accuracy (sorting) or the average error (a number) over many examples.
  const check = num ? "Find the average error" : "Check accuracy";
  if (s.phase === "testset" && t.testCount && !t.test) {
    if (grade === 8) beats.push(beat("tg-test-intro", [
      [`One ${W.one} can't tell us how good our ${num ? "line" : "boundary"} really is.`, "point:graph"],
      [`So here are ${t.testCount} more ${W.many}. For each one, we already know the real ${num ? "height" : "answer"}.`, "point:table"],
      [`They're the ones with a ring around them.${!num && t.testBoth ? ` There are ${many(L0)} and ${many(L1)} among them.` : ""}`, "point:grey"],
      [num ? "Your line will predict each one, and we'll find how far off it is." : "Our boundary will predict each one, and we'll count how many it gets right.", "point:table"],
      [`Press ${check}.`, `press:${check}`],
    ]));
    if (grade === 9 && t.collected === 0) beats.push(beat("tg-check-collect", [
      [`The computer has learned. But is it good at ${W.many} it has never seen?`, "point:model"],
      [`To find out, let's collect ${t.testCount} brand-new ${W.many}, just like before.`, null],
      ["The computer won't learn from these. We'll only use them to check it.", "point:table"],
      [num ? "Spread them out: some early hours, and some late." : `Make sure some of them are ${many(L0)} and some are ${many(L1)}, so we can check both groups.`, null],
      [`Collect ${t.testCount} new ${W.many}.`, "point:controls"],
    ]));
    if (grade === 9 && t.missing) beats.push(beat(`tg-check-need-${t.collected}`, [
      [`All of these are ${many(t.missing === L0 ? L1 : L0)}. Collect at least one ${t.missing} too, so we can check both groups.`, "point:controls"],
    ]));
    if (grade === 9 && t.checkReady) beats.push(beat("tg-check-ready", [
      [num ? "Great! Now let's see how far off the computer's line is for these." : "Great! Now let's see how many of these the computer gets right.", "point:table"],
      [`Press ${check}.`, `press:${check}`],
    ]));
    if (grade === 10) beats.push(beat("tg-test-intro", [
      [`Now the test. The ${t.testCount} testing ${W.many}, the ones the machine never learned from, come back. They have a ring around them${!num && t.testBoth ? `, and there are ${many(L0)} and ${many(L1)} among them` : ""}.`, "point:grey"],
      [num ? "For each one, the machine predicts a height, and we find how far off it is. Watch!" : "For each one, the machine predicts, and we check its answer against the real one. Watch!", "run-test"],
    ]));
  }
  if (s.phase === "testset" && t.test) {
    const r = t.test, model = grade === 8 ? "your line" : `the ${machine}'s line`;
    const onward: [string, string | null] = grade === 8
      ? [num ? "Press Finish." : `So our boundary is right about ${r.percent} percent of the time. Press Finish.`, "press:Finish"]
      : [grade === 10 ? "That's the machine's test score. Now let's use the trained model on something new. Press Predict something new." : "Now let's use what the computer learned to predict something new. Press Predict something new.", "press:Predict something new"];
    if (num) beats.push(beat("tg-test-result", [
      [`Here are the errors for all ${r.total} ${W.many}.`, "point:table"],
      ["To find the average error, we add them all up,", "point:calc|calc:1"],
      [`that's ${r.sum}${u}, and divide by ${r.total}.`, "point:calc|calc:2"],
      [`So, on average, ${model} is ${r.average}${u} off.`, "point:big"],
      [(r.average ?? 0) <= 0.5 ? "That's very close!" : "That's not bad. More data, spread out over the hours, would make it even better.", "point:big"],
      onward,
    ]));
    else beats.push(beat("tg-test-result", [
      [`It got ${r.right} out of ${r.total} right.`, "point:calc|calc:1"],
      [`Accuracy tells us how often it is right. We divide the number right by the number checked. ${r.right} divided by ${r.total} is ${r.percent} percent.`, "point:calc|calc:2"],
      [r.score && r.miss ? `It got ${r.score[0]} of ${r.score[1]} ${many(L0)} right, and ${r.miss[0]} of ${r.miss[1]} ${many(L1)}.` : null, "point:table"],
      [(r.right ?? 0) < r.total && grade >= 9 && `It got some wrong, and that's normal. With more training data, especially near the ${W.shape === "circle" ? "edge of the target" : "line"}, it would do even better.`, "point:table"],
      onward,
    ]));
  }
  return beats;
}
