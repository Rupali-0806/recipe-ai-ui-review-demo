import { runJob } from "./jobs.mjs";

const cacheLimit = 8 * 1024 * 1024;
const clips = new Map();
const pending = new Map();
let cacheBytes = 0;

export function narrate(text, signal) {
  const cached = clips.get(text);
  if (cached) {
    clips.delete(text);
    clips.set(text, cached);
    return Promise.resolve(cached);
  }
  const active = (job) => [...job.signals].some((listener) => !listener.aborted);
  const existing = pending.get(text);
  if (existing && active(existing)) {
    existing.signals.add(signal);
    return existing.request;
  }
  for (const [key, job] of pending) {
    if (!active(job)) pending.delete(key);
  }
  if (pending.size >= 16) return Promise.reject(new Error("Narration queue is full."));

  const job = { signals: new Set([signal]), request: null };
  const request = runJob("voice", text, () => active(job)).then((wav) => {
    if (!active(job)) throw new Error("The narration request ended.");
    if (wav.length <= cacheLimit) {
      while (cacheBytes + wav.length > cacheLimit) {
        const oldest = clips.keys().next().value;
        cacheBytes -= clips.get(oldest).length;
        clips.delete(oldest);
      }
      clips.set(text, wav);
      cacheBytes += wav.length;
    }
    return wav;
  }).finally(() => {
    if (pending.get(text) === job) pending.delete(text);
  });
  job.request = request;
  pending.set(text, job);
  return request;
}
