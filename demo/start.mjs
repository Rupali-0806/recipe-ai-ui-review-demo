import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createDemoApi } from "./api.mjs";
import { createReviewerAccess } from "./reviewer-access.mjs";

const root = fileURLToPath(new URL("../dist", import.meta.url));
const index = resolve(root, "index.html");
if (!(await stat(index).catch(() => null))?.isFile()) {
  console.error("Build the demo first with npm ci and npm run build.");
  process.exit(1);
}

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".png": "image/png", ".txt": "text/plain; charset=utf-8",
};

async function serve(req, res) {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = resolve(root, "." + path);
    if (!["GET", "HEAD"].includes(req.method) || (file !== root && !file.startsWith(root + sep))) {
      res.writeHead(404).end("Not found");
      return;
    }
    const exists = (await stat(file).catch(() => null))?.isFile();
    const target = exists ? file : extname(path) ? null : index;
    if (!target) {
      res.writeHead(404).end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": types[extname(target)] ?? "application/octet-stream" });
    if (req.method === "HEAD") res.end();
    else createReadStream(target).on("error", () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(400).end("Bad request");
  }
}

const api = createDemoApi();
const onRender = process.env.RENDER === "true";
const passwordHash = process.env.DEMO_REVIEW_PASSWORD_HASH;
const reviewerAccess = onRender || passwordHash
  ? createReviewerAccess({ passwordHash: passwordHash ?? "", secure: onRender })
  : (_req, _res, next) => next();
const port = Number(process.env.PORT ?? 4180);
const host = process.env.DEMO_HOST ?? "127.0.0.1";
createServer(async (req, res) => {
  try {
    await reviewerAccess(req, res, () => api(req, res, () => serve(req, res)));
  } catch {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
}).listen(port, host, () => {
  console.log(`Recipe AI UI demo at http://${host}:${port}`);
});
