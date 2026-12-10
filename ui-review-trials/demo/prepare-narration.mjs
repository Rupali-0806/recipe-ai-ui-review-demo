import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const model = "vits-piper-en_GB-alba-medium";
const root = fileURLToPath(new URL("../.demo-voice/", import.meta.url));
const url = `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/${model}.tar.bz2`;
const sha256 = "fcd45962906933eec4431d3688f7d74aaac8713c87c6717f91fd3b23463aa1a1";
export const voiceDir = join(root, model);

export async function prepareNarration() {
  try {
    await access(join(voiceDir, "en_GB-alba-medium.onnx"));
    return;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  await mkdir(root, { recursive: true });
  const temp = await mkdtemp(join(root, "download-"));
  try {
    const archive = join(temp, "alba.tar.bz2");
    const response = await fetch(url, { signal: AbortSignal.timeout(180_000) });
    if (!response.ok || !response.body) throw new Error(`Voice model download failed (HTTP ${response.status}).`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));

    const hash = createHash("sha256");
    for await (const data of createReadStream(archive)) hash.update(data);
    if (hash.digest("hex") !== sha256) throw new Error("Voice model checksum mismatch.");

    await promisify(execFile)("tar", ["-xjf", archive, "-C", temp]);
    await rename(join(temp, model), voiceDir);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await prepareNarration();
}
