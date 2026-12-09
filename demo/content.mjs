const ct = { key: "ct", title: "Computational Thinking", style: "ct" };
const ai = { key: "ai_explorer", title: "AI Explorer", style: "ai_explorer" };

const stage = (text) => ({ blocks: [{ kind: "text", id: "example", text }] });
const frame = (title, say, example = say) => ({ title, say, stage: stage(example) });
const numberInput = { type: "numbers", fields: [{ key: "total", label: "Total" }] };

const lesson = {
  title: "Packing Equal Boxes",
  summary: "Use multiplication to count objects in equal groups.",
  goal: "Find the total by multiplying the number of groups by the number in each group.",
  formal: "Total equals number of groups times number in each group.",
  terms: [["Equal groups", "Groups that hold the same number of items"]],
  F01: frame("Packing day", "We are packing toy blocks into boxes. Each box gets the same number of blocks."),
  F02: frame("The shortcut", "When every box holds the same amount, multiply the number of boxes by the amount in one box.", "Boxes × blocks per box = total blocks"),
  F03: [frame("Two boxes", "Two boxes with three blocks each hold six blocks in all.", "2 × 3 = 6")],
  F04: {
    ...frame("Your turn", "Three boxes each hold four blocks. How many blocks are there altogether?", "3 boxes · 4 blocks per box"),
    input: numberInput,
    accept: { total: 12 },
    C: "Three times four is twelve.",
    hint: { text: "Add four for each box." },
  },
  F05: frame("Check the rule", "Four plus four plus four is the same as three times four.", "4 + 4 + 4 = 3 × 4"),
  F06: [{
    ...frame("Try it with bags", "Five bags hold two marbles each. How many marbles are there?", "5 bags · 2 marbles per bag"),
    input: numberInput,
    accept: { total: 10 },
    solve: { say: "Five times two is ten." },
    H: { text: "Count by twos for each bag." },
  }],
  F07: frame("Remember the shortcut", "Find the number of groups. Find the amount in each group. Multiply to get the total.", "Groups × amount in each group"),
};

const quiz = [
  ...[[2, 5], [3, 3], [4, 2], [5, 4], [3, 6], [4, 4], [5, 5]].map(([groups, each]) => ({
    q: `There are ${groups} boxes with ${each} blocks in each box. How many blocks are there altogether?`,
    a: String(groups * each),
    d: [groups + each, groups * each - 1, groups * each + 2].map(String),
    why: `Multiply ${groups} groups by ${each} blocks per group.`,
  })),
  { q: "What must be true of equal groups?", a: "Each group has the same size", d: ["Each group has a different size", "Every group is empty", "There are always two groups"], why: "Equal groups hold the same number of items." },
  { q: "What does the answer tell you when you multiply equal groups?", a: "The total number of items", d: ["The size of one group", "The number of groups", "The size of the smallest item"], why: "Multiplication gives the combined total." },
  { q: "Which addition matches 3 groups of 5?", a: "5 + 5 + 5", d: ["3 + 5", "3 + 3 + 3", "5 + 5"], why: "Add five once for each of the three groups." },
];

const activity = {
  title: "Sort the Toy Boxes",
  icon: "📦",
  kind: "class",
  tool: "threshold",
  concept: "classify",
  conceptLabel: "Sorting into Groups",
  labels: ["Light box", "Heavy box"],
  x: ["Weight", "kg", 1],
  y: ["Group", "", 1],
  controls: ["Weight"],
  stepThrough: true,
  trials: 4,
  sequence: [[2, 0], [8, 0], [4, 0], [7, 0]],
  rule: { type: "threshold", at: 5, below: 0 },
  newCase: { x: 6, y: 0 },
  success: 0.8,
  action: "Weigh a box",
  prompt: "Weigh four sample boxes to collect examples.",
  edit: "Move the divider so it separates light boxes from heavy boxes.",
  hook: "Can you teach a sorter to recognize a heavy box?",
  conceptWhy: "The prediction is a group name.",
  intro: {
    scenario: "A toy shop needs to sort boxes into light and heavy groups.",
    data: "Weigh a few boxes and watch which group each one goes into.",
    predict: "Use the examples to decide where a new box belongs.",
  },
  scene: { main: "📦", x: "⚖️", groups: ["🪶", "📦"] },
};

export const ctCode = "GX-DEMO-CT";
export const aiCode = "GX-DEMO-AI";
export const topics = {
  [ctCode]: {
    code: ctCode, title: lesson.title, grade: 5, unit: "Equal Groups", module: ct, status: "published", builtin: false,
    content: {
      lesson,
      mathlab: [{
        id: "W1", text: "Four boxes each hold six blocks. How many blocks are there altogether?",
        steps: [{ inputs: ["4", "6"], op: "×", output: "24", say: "Multiply the number of boxes by the blocks in each box." }],
        answer: "24 blocks", answerDistractors: ["10 blocks", "20 blocks"], distractors: ["+", "5"],
      }],
      quiz,
    },
  },
  [aiCode]: {
    code: aiCode, title: activity.title, grade: 6, unit: null, module: ai, status: "published", builtin: false,
    content: {
      activity,
      guide: {
        question: activity.hook,
        story: activity.intro.scenario,
        type: "C",
        typeWhy: "This is classification because the answer is a group, light or heavy.",
        dataCollection: "Every box gives us a weight and the group it belongs to.",
        inputs: "The weight of each box in kilograms.",
        output: "The group the box belongs to.",
        pattern: "The lighter boxes land on one side of the divider.",
        realWorld: "A parcel sorter can use weight to group packages.",
        howToPlay: ["Weigh the sample boxes.", "Fit the divider.", "Predict the group for a new box."],
        predictTip: "Look at which side of the divider the new weight falls on.",
        wrapUp: "Classification uses examples to predict the group for something new.",
      },
    },
  },
};

export const modules = Object.values(topics).map((topic) => ({
  ...topic.module, builtin: true, assigned: true, guide: false,
  topics: [{
    code: topic.code, title: topic.title, grade: topic.grade, unit: topic.unit, builtin: topic.builtin,
    has_mathlab: Boolean(topic.content.mathlab), has_quiz: Boolean(topic.content.quiz),
    kind: topic.content.activity?.kind ?? null, type: topic.content.activity ? "C" : null,
    practiceTopics: null,
  }],
}));
