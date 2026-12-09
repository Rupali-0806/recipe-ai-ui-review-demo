// Rio's lesson for an AI Explorer experiment played through a grade flow
// (public/tools/ai-explorer/grade-flows.js): the same experiment taught at the
// level of one grade, from "a model uses patterns to predict" (Grade 6) to the
// whole workflow of collect → split → train → test → predict (Grade 10).
// The game sends where the student is and the numbers on screen (`s.g`, see
// summary() in grade-flows.js), so everything Rio says matches what is shown.
import { AGENT } from "@/features/agent/agent";
import type { AIModuleGuide } from "./types";
import { said, sentences, type Beat, type ExplorerState, type Target } from "./lesson";

/** The grades the AI Explorer can be taught at, each with its one big idea. */
export const GRADE_FLOWS: Record<number, { idea: string; line: string; stages: string[] }> = {
  6: { idea: "Prediction", line: "A model uses patterns to predict an outcome.", stages: ["Meet the model", "Watch a prediction", "Your prediction", "Check"] },
  7: { idea: "Error", line: "Predictions can differ from actual outcomes.", stages: ["Try it for real", "Ask the model", "Compare", "Error"] },
  8: { idea: "Evaluation", line: "Judge a model across several examples.", stages: ["Unseen examples", "Predict", "Compare", "Score"] },
  9: { idea: "Training", line: "Errors guide how a model adjusts itself.", stages: ["Training data", "Predict", "Error", "Adjust", "Test"] },
  10: { idea: "Complete workflow", line: "Collect, split, train, test, then predict.", stages: ["Collect", "Split", "Train", "Test", "Predict"] },
};
export const GRADES = [6, 7, 8, 9, 10] as const;

/** What the game reports about a grade flow (summary() in grade-flows.js). */
export type GradeSummary = {
  grade: number; stage: number; phase: string; session: number;
  model: "pins" | "line" | "curve"; labels: string[] | null;
  n: number; need: number;
  case: string | null; guess: string | null; pred: string | null; actual: string | null;
  correct: boolean | null; error: string | null;
  answered: boolean; answerOk: boolean | null; attempts: number; expect: string | null;
  score: string | null; scoreNote: string | null;
  trainN: number; testN: number;
  k: number; sub: string | null; adjust: "up" | "down" | "push" | "pull" | null;
  rounds: number; trained: boolean; before: string | null; after: string | null;
  balanced: boolean; firstLabel: string | null;
  split: { train: number; test: number } | null; pipe: number; shown: number; compared: number;
  running: boolean; done: boolean; action: string; xName: string; yName: string | null;
};

// "6.5 m" → "6.5 metres", so numbers on screen are said properly.
const UNITS = /(-?\d+(?:\.\d+)?) ?(°C|km\/h|\/min|\/10|cm|km|ml|kg|min|AU|m|h|s|%|g|t)(?![A-Za-z])/g;
const say = (t: string | null | undefined) => (t ?? "").replace(UNITS, (_, v: string, u: string) => said(v, u));
const lower = (s: string) => s.replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase());
const noStop = (s: string) => s.trim().replace(/[.!]+$/, "");

export function gradeBeats(g: AIModuleGuide, s: ExplorerState): Beat[] {
  const x = s.g;
  if (!x) return [];
  const beats: Beat[] = [];
  const add = (id: string, at: Target, lines: string[], then?: Target) =>
    beats.push({ id: `g${x.grade}:${x.session}:${id}`, at, lock: true, lines: lines.filter(Boolean).map(say), then });
  const isC = !!x.labels;
  const [g0, g1] = x.labels ?? ["", ""];
  const welcome = (aim: string) => [
    `Hi! I'm ${AGENT.name}.`, aim, ...sentences(g.story).slice(0, 2), `Here's our question. ${g.question}`,
  ];
  const wrap = () => add("done", "scene", [
    `Today's big idea: ${GRADE_FLOWS[x.grade].line}`,
    ...sentences(g.realWorld).slice(0, 1),
    "Great work! Play again, or try another experiment.",
  ]);
  if (x.done) { wrap(); return beats; }

  switch (x.grade) {
    case 6: {
      if (x.phase === "g6-meet") {
        add("welcome", "scene", welcome("Today we'll see how an AI makes a prediction."));
        add("model", "graph", isC ? [
          `This AI has already learned from ${x.trainN} past tries. Each dot on the graph is one of them.`,
          `The coloured areas are its pattern: where it expects ${g0}, and where it expects ${g1}.`,
          "The AI keeps a few pins for each group. A new case belongs to the group of its nearest pin.",
          "Press Show me a prediction.",
        ] : [
          `This AI has already learned from ${x.trainN} past tries. Each dot on the graph is one of them.`,
          `The purple ${x.model} is the pattern it found. For each ${lower(x.xName)}, it shows the ${lower(x.yName ?? "answer")} the AI expects.`,
          "Press Show me a prediction.",
        ], "action");
      }
      if (x.phase === "g6-demo" && !x.actual) add("demo", "graph", [
        `Here's a new case the AI has never seen: ${x.case}.`,
        isC ? `The AI finds the star's nearest pin. It's a ${x.pred} pin, so the AI predicts ${x.pred}.`
          : `The AI goes up from the star to its ${x.model}, then reads across. It predicts ${x.pred}.`,
        "That's a prediction: a smart guess based on a pattern.",
        "Let's run it for real and check. Press Run it to check.",
      ], "action");
      if (x.phase === "g6-demo" && x.actual) add("demo-result", "scene", [
        `The real result was ${x.actual}.`,
        x.correct ? "The AI was right! The pattern worked." : isC ? "The AI got this one wrong. Patterns aren't perfect." : `The AI said ${x.pred}. Close, but not exact. Patterns aren't perfect.`,
        "Now it's your turn to predict.",
      ], "continue");
      if (x.phase === "g6-own" && !x.actual && x.n === 0) add("own", "controls", [
        "Move the sliders to make a new case of your own. The star on the graph moves with you.",
        isC ? "Use the AI's pattern: which coloured area is the star in? Then choose the group you think."
          : `Use the AI's pattern: read the ${x.model} at the star, then type your prediction in the box.`,
        "Then press Check.",
      ], "answer");
      if (x.phase === "g6-own" && x.actual) add(`own-${x.n}`, "scene", [
        `You predicted ${x.guess}, and the real result was ${x.actual}.`,
        x.answerOk ? "Well done! You used the pattern, just like the AI." : `Not this time. The AI's pattern said ${x.pred}.`,
        "Try another case, or press Finish when you're ready.",
      ], "continue");
      break;
    }

    case 7: {
      if (x.phase === "g7-try" && x.n === 0) add("welcome", "scene", [
        ...welcome("Today we'll check whether an AI's prediction matches what really happens."),
        `First, let's try it for real. The inputs are ${lower(noStop(g.inputs))}.`,
        `Set them with the sliders, then press ${x.action}.`,
      ], "action");
      if (x.phase === "g7-try" && x.n > 0) add(`try-${x.n}`, "controls", [`Choose quite different settings this time, then press ${x.action}.`], "action");
      if (x.phase === "g7-ask") add(`ask-${x.n}`, "scene", [
        `The real result was ${x.actual}. This is the actual outcome.`,
        "Now let's ask the AI to predict the very same case. Press Ask the AI.",
      ], "action");
      if (x.phase === "g7-compare" && !x.answered && x.attempts === 0) add(`cmp-${x.n}`, "graph", isC ? [
        `The AI predicted ${x.pred}. What really happened was ${x.actual}.`,
        "Is the AI's prediction correct or incorrect? Choose one.",
      ] : [
        `The AI predicted ${x.pred}. What really happened was ${x.actual}.`,
        "The gap between them is called the error.",
        "Error is the bigger number minus the smaller one, so it's never negative.",
        "Type the error in the box, then press Check.",
      ], "answer");
      if (x.phase === "g7-compare" && !x.answered && x.attempts === 1) add(`retry-${x.n}`, "answer", [
        isC ? "Not quite. Are the two the same group? Look again." : "Not quite. Subtract the smaller number from the bigger one, and try again.",
      ], "answer");
      if (x.phase === "g7-compare" && x.answered) add(`ans-${x.n}`, "table", [
        x.answerOk ? "That's right!" : "Let's look at it together.",
        isC ? (x.correct ? "The AI's prediction matched what really happened. It was correct." : "The AI predicted a different group from what really happened. It was incorrect.")
          : `The error is ${x.expect}: the gap between ${x.actual} and ${x.pred}.`,
        x.n >= x.need ? "You've compared three cases. Even good AI makes errors, so we always check. Press Finish." : "Let's try another input.",
      ], "continue");
      break;
    }

    case 8: {
      if (x.phase === "g8-set") add("welcome", "table", [
        ...welcome("Today we'll judge how good an AI is, not from one example, but from many."),
        `In the table are ${x.testN} examples the AI has never seen. We already know the actual result of each one.`,
        "Press Get the AI's predictions.",
      ], "action");
      if (x.phase === "g8-pred" && x.shown >= x.testN) add("preds", "table", [
        "Now every row shows the actual result and the AI's prediction side by side.",
        "Press Compare each one.",
      ], "action");
      if (x.phase === "g8-compare" && x.compared >= x.testN) add("compared", "table", isC ? [
        "A tick is a correct prediction. A cross is an incorrect one.",
        "One example can't tell us how good the AI is, so we score it on all of them.",
        "Press Score the AI.",
      ] : [
        "Each row now shows how far off the AI was: its error.",
        "One example can't tell us how good the AI is, so we score it on all of them.",
        "Press Score the AI.",
      ], "action");
      if (x.phase === "g8-score" && !x.answered && x.attempts === 0) add("score", "answer", isC ? [
        "For sorting into groups, we use accuracy.",
        `Accuracy is the number correct, divided by the total, times 100. Here the total is ${x.testN}.`,
        "Work it out, type it in the box, and press Check.",
      ] : [
        "For predicting numbers, we use the average error.",
        `Add up all the errors, then divide by ${x.testN}.`,
        "Work it out, type it in the box, and press Check.",
      ], "answer");
      if (x.phase === "g8-score" && !x.answered && x.attempts === 1) add("score-retry", "answer", [
        isC ? "Not quite. Count the ticks first, then divide by the number of rows, and times by 100." : "Not quite. Add the Error column carefully, then divide by the number of rows.",
      ], "answer");
      if (x.phase === "g8-score" && x.answered) add("scored", "table", [
        x.answerOk ? `Correct! ${isC ? "The accuracy" : "The average error"} is ${x.expect}.` : `The answer is ${x.expect}.`,
        isC && x.scoreNote ? `That's ${x.scoreNote}.` : "",
        "Testing on many unseen examples tells us how much we can trust the AI. Press Finish.",
      ], "continue");
      break;
    }

    case 9: {
      if (x.phase === "g9-data") add("welcome", "graph", [
        ...welcome("Today we'll watch an AI learn."),
        `These dots are the training data: ${x.trainN} examples with the right answers.`,
        isC ? `The AI's pins start in poor places, so it only gets ${x.before}.` : `The AI's ${x.model} starts flat, so its guesses are poor: ${x.before}.`,
        "Training means three steps, again and again: predict, measure the error, and adjust.",
        "Press Start training.",
      ], "action");
      if (x.phase === "g9-step" && x.k === 0) add("first-step", "action", ["Let's do it one example at a time. Press Train on one example, and watch all three steps."], "action");
      if (x.phase === "g9-step" && x.sub === "done") {
        const detail = x.k <= 3;
        add(`step-${x.k}`, "graph", isC ? [
          detail ? `Example ${x.k}: ${x.case}. The AI predicted ${x.pred}.` : `The AI predicted ${x.pred}.`,
          x.correct ? `That's right, so it just pulls a ${x.actual} pin a little closer.` : `But the answer is ${x.actual}. That's an error!`,
          !x.correct ? `So it adjusts: it pulls a ${x.actual} pin closer, and pushes the ${x.pred} pin away.` : "",
          x.k === 3 ? "See how each error nudges the AI? Doing this by hand is slow. Press Train on all the data." : "Train on the next example.",
        ] : [
          detail ? `Example ${x.k}: ${x.case}. The AI predicted ${x.pred}, but the actual answer was ${x.actual}.` : `It predicted ${x.pred}; the actual answer was ${x.actual}.`,
          `The error is ${x.error}.`,
          x.adjust === "up" ? `The prediction was too low, so the AI moves its ${x.model} up there.` : `The prediction was too high, so the AI moves its ${x.model} down there.`,
          x.k === 3 ? "See how each error nudges the AI? Doing this by hand is slow. Press Train on all the data." : "Train on the next example.",
        ], x.k >= 3 ? "continue" : "action");
      }
      if (x.phase === "g9-auto" && x.trained) add("trained", "action", [
        `Training done! The AI went through all the examples ${x.rounds} times.`,
        `At the start it scored ${x.before}. Now it scores ${x.after}.`,
        "But the real test is data it has never seen. Press Test on new data.",
      ], "action");
      if (x.phase === "g9-test" && x.shown >= x.testN) add("tested", "table", [
        `On ${x.testN} new examples: ${x.score}.`,
        "Just like in Grade 8, testing on unseen data shows how well the training really worked. Press Finish.",
      ], "continue");
      break;
    }

    case 10: {
      if (x.phase === "g10-collect" && x.n === 0) add("welcome", "scene", [
        ...welcome("Today you'll run the whole AI workflow yourself."),
        "Collect data, split it, train, test, and then predict.",
        `Step one: collect. Set the inputs and press ${x.action}. Get at least ${x.need} tries, spread across low, middle and high settings.`,
      ], "action");
      if (x.phase === "g10-collect" && x.n >= x.need && x.balanced) add("enough", "continue", [
        `You have ${x.n} data points. That's enough to continue. Press Next: split my data.`,
      ], "continue");
      if (x.phase === "g10-collect" && x.n >= x.need && !x.balanced) add(`unbalanced-${x.n}`, "controls", [
        `All your results are ${x.firstLabel}. The AI needs examples of both groups to learn the difference.`,
        "Try some very different settings.",
      ], "action");
      if (x.phase === "g10-split" && !x.split) add("split", "table", [
        "Next, we split the data into two sets.",
        "The training set is what the AI learns from.",
        "The test set is kept hidden during training, so we can check the AI fairly afterwards, like a surprise quiz.",
        "Choose how much to keep for testing, then press Split my data.",
      ], "action");
      if (x.phase === "g10-split" && x.split) add("splitted", "table", [
        `${x.split.train} examples for training, and ${x.split.test} for testing.`,
        "Now the computer runs the rest for us, step by step. Press Run.",
      ], "continue");
      if (x.phase === "g10-run" && x.pipe === 1) add("training", "graph", [
        "First it trains on the training set: predict, measure the error, adjust, again and again.",
      ]);
      if (x.phase === "g10-run" && x.pipe >= 3) add("tested", "table", [
        `Then it tested itself on the hidden test set: ${x.score}.`,
        "The model is ready. Press Predict new inputs.",
      ], "continue");
      if (x.phase === "g10-predict" && !x.actual && x.n === 0) add("predict", "controls", [
        "Move the sliders to any new case. The AI's prediction updates as you move.",
        "When you're ready, press Check in real life.",
      ], "action");
      if (x.phase === "g10-predict" && x.actual) add(`checked-${x.n}`, "scene", [
        `The AI predicted ${x.pred}, and the real result was ${x.actual}.`,
        x.correct ? "Spot on!" : isC ? "Not this time. No model is perfect." : `An error of ${x.error}.`,
        "Try another case, or press Finish.",
      ], "continue");
      break;
    }
  }
  return beats;
}
