import { fork } from "node:child_process";

// GeoIP and ONNX both hold large native allocations. Run one at a time,
// waiting for OS cleanup before starting the next job on the 512 MiB plan.
let tail = Promise.resolve();
let count = 0;

export async function runJob(kind, input, active = () => true) {
  if (count >= 32) throw new Error("Demo worker queue is full.");
  count++;
  const request = tail.then(() => new Promise((resolve, reject) => {
    if (!active()) return reject(new Error("Request ended."));
    const child = fork(new URL("./worker.mjs", import.meta.url), [], {
      serialization: "advanced", execArgv: [], timeout: 90000, killSignal: "SIGKILL",
    });
    let result, failure;
    child.once("message", (value) => { result = value; });
    child.on("error", (error) => { failure = error; });
    child.once("close", (code, signal) => {
      clearInterval(check);
      if (failure || code !== 0 || result === undefined) {
        reject(failure ?? new Error(`Demo worker stopped before completion (${signal ?? code}).`));
      } else resolve(result);
    });
    const check = setInterval(() => {
      if (!active()) child.kill("SIGKILL");
    }, 250);
    child.send({ kind, input });
  }));
  tail = request.then(() => {}, () => {});
  try { return await request; }
  finally { count--; }
}
