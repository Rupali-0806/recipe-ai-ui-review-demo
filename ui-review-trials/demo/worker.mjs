import { join } from "node:path";
import { prepareNarration, voiceDir } from "./prepare-narration.mjs";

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
  const voice = await loadVoice();
  let total = 0;
  // Keep long requests within the free instance's inference memory budget.
  const parts = text.match(/.{1,72}(?=\s|$)|\S{1,72}/gu) ?? [];
  const clips = [];
  for (const part of parts) {
    const { samples } = await voice.generateAsync({ text: part.trim(), sid: 0, speed: 0.94 });
    total += samples.length;
    if (total > 4 * 1024 * 1024) throw new Error("Narration exceeds audio budget.");
    clips.push(samples);
  }
  return encodeWav(clips, voice.sampleRate);
}

process.once("message", async ({ kind, input }) => {
  try {
    let result;
    if (kind === "location") {
      const { default: geoip } = await import("geoip-lite");
      const location = geoip.lookup(input);
      result = { city: location?.city || null, country: location?.country || null };
    } else if (kind === "voice") {
      result = await generate(input);
    }
    await new Promise((resolve, reject) => {
      process.send(result, (error) => error ? reject(error) : resolve());
    });
  } catch {
    process.exitCode = 1;
  } finally {
    process.disconnect();
  }
});
