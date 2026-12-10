import { join } from "node:path";
import { prepareNarration, voiceDir } from "./prepare-narration.mjs";

const cacheLimit = 8 * 1024 * 1024;
const clips = new Map();
const pending = new Map();
let cacheBytes = 0;
let engine;
let queue = Promise.resolve();

async function loadVoice() {
  await prepareNarration();
  const { default: sherpa } = await import("sherpa-onnx-node");
  return sherpa.OfflineTts.createAsync({
    model: {
      provider: "cpu",
      numThreads: 1,
      vits: {
        model: join(voiceDir, "en_GB-alba-medium.onnx"),
        tokens: join(voiceDir, "tokens.txt"),
        dataDir: join(voiceDir, "espeak-ng-data"),
      },
    },
  });
}

function encodeWav(clips, sampleRate) {
  const length = clips.reduce((sum, clip) => sum + clip.length, 0);
  if (!length) throw new Error("Narration produced no audio.");
  const wav = Buffer.alloc(44 + length * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(length * 2, 40);

  const fade = Math.max(1, Math.round(sampleRate * 0.015));
  let offset = 44;
  for (const clip of clips) {
    for (let i = 0; i < clip.length; i++) {
      const gain = 0.78 * Math.min(1, i / fade, (clip.length - 1 - i) / fade);
      const sample = Math.max(-1, Math.min(1, clip[i] * gain));
      wav.writeInt16LE(Math.round(sample * 32767), offset);
      offset += 2;
    }
  }
  return wav;
}

async function generate(text) {
  engine ??= loadVoice().catch((error) => { engine = undefined; throw error; });
  const voice = await engine;
  // Keep long requests within the free instance's inference memory budget.
  const parts = text.match(/.{1,135}(?=\s|$)|\S+/gu) ?? [];
  const clips = [];
  for (const part of parts) {
    const { samples } = await voice.generateAsync({ text: part.trim(), sid: 0, speed: 0.94 });
    clips.push(samples);
  }
  return encodeWav(clips, voice.sampleRate);
}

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
  const request = queue.then(() => {
    if (!active(job)) throw new Error("The narration request ended.");
    return generate(text);
  }).then((wav) => {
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
  queue = request.catch(() => {});
  return request;
}
