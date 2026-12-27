// Run after npm run build with node --test demo/narration.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { narrate } from "./narration.mjs";
import { runJob } from "./jobs.mjs";

test("cancelled work releases the queue for login location lookup", async () => {
  await assert.rejects(runJob("voice", "Cancelled", () => false), /ended/);
  assert.deepEqual(await runJob("location", "127.0.0.1"), { city: null, country: null });
});

test("shared narration survives one disconnect and transfers the entire WAV", async () => {
  const text = "Today we will explore computational thinking together. ".repeat(3);
  const first = new AbortController();
  const second = new AbortController();
  const a = narrate(text, first.signal);
  const b = narrate(text, second.signal);
  assert.equal(a, b);
  first.abort();
  const audio = await b;
  assert.equal(audio.toString("ascii", 0, 4), "RIFF");
  assert.equal(audio.readUInt32LE(40), audio.length - 44);
  assert.ok(audio.length > 128 * 1024);
  assert.equal(await narrate(text, second.signal), audio);
});
