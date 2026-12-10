import { readFile } from "node:fs/promises";

const root = new URL("../backend/", import.meta.url);
const read = (name) => readFile(new URL(name, root), "utf8");
const fixtures = JSON.parse(await read("topics.json"));

export const ctCode = "G6.1";

const definitions = [
  { key: "ct", title: "Computational Thinking", subtitle: "Explore problems step by step", style: "ct" },
  { key: "ai_explorer", title: "AI Explorer", subtitle: "Learn from examples", style: "ai_explorer" },
];

export const topics = new Map();
export const modules = definitions.map((module) => ({
  ...module,
  builtin: true,
  assigned: true,
  guide: false,
  topics: fixtures[module.key].map(({ code, title, grade, unit, content }) => {
    const activity = content.activity;
    topics.set(code, { code, title, grade, unit, content, module, builtin: true, status: "published" });
    return {
      code, title, grade, unit, builtin: true, has_mathlab: Boolean(content.mathlab),
      has_quiz: Boolean(content.quiz), kind: activity?.kind ?? null, type: activity?.type ?? null,
      practiceTopics: content.practiceTopics ?? null,
    };
  }),
}));

export const mathLabIds = new Set((topics.get(ctCode).content.mathlab ?? []).map(({ id }) => id));
export const scripts = new Map(await Promise.all([
  ["ct:g6-1", "lessons/numbers.js"],
  ["ai:activities", "lessons/experiments.js"],
].map(async ([key, file]) => [key, await read(file)])));

const toolFiles = [
  ["ct-lessons", [
    "core", "fbuild", "recap", "remote", "scene", "icons", "scene2", "inputs", "learn", "app",
  ]],
  ["ai-explorer", [
    "sketch-math", "evaluators", "intro-film", "film-scenes", "focused-experience", "target-board-copy",
    "target-grade-core", "explorer", "generated", "canvas-bridge",
  ]],
];

export const tools = new Map(await Promise.all(toolFiles.map(async ([tool, files]) => [
  tool, (await Promise.all(files.map((name) => read(`protected_tools/${tool}/${name}.js`)))).join("\n;\n"),
])));
