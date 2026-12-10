import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformWithEsbuild, defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createDemoApi } from "./demo/api.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Production builds minify what stays public under tools/ (the shared lesson canvas, the emoji sprites): Vite copies
 *  public/ as it is, so these would otherwise ship as readable source. The lesson players themselves are not here at
 *  all: they are served only to signed-in users (backend/services/protected_tools.py). */
function minifyPublicTools(): Plugin {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  return {
    name: "minify-public-tools",
    apply: "build",
    async closeBundle() {
      const root = path.resolve(__dirname, "dist/tools");
      let files: string[] = [];
      try { files = walk(root).filter((f) => /\.(js|css)$/.test(f)); } catch { return; }
      for (const f of files) {
        const out = await transformWithEsbuild(readFileSync(f, "utf8"), f, { minify: true, legalComments: "none", loader: f.endsWith(".css") ? "css" : "js" });
        writeFileSync(f, out.code);
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    minifyPublicTools(),
    {
      name: "review-api",
      configureServer(server) {
        server.middlewares.use(createDemoApi());
      },
      configurePreviewServer(server) {
        server.middlewares.use(createDemoApi());
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Pre-bundle the heavy libraries up front, so the first visit to a page that uses one never stops to bundle it
  // (and reload) mid-session.
  optimizeDeps: {
    include: ["react", "react-dom", "react-router-dom", "framer-motion", "lucide-react", "@phosphor-icons/react", "three", "@react-three/fiber", "recharts", "canvas-confetti", "clsx"],
  },
  server: {
    host: "127.0.0.1",
    port: 4181,
    strictPort: true,
    // Compile every page as soon as the dev server starts, not on its first visit. The source is read across the
    // Docker bind mount, which is slow file by file, so a page's first open used to wait while its modules were
    // compiled one request at a time; warmed, it opens straight from the server's cache.
    warmup: {
      clientFiles: ["./src/main.tsx", "./src/App.tsx", "./src/pages/**/*.tsx", "./src/layouts/**/*.tsx", "./src/ui/**/*.tsx", "./src/features/**/*.{ts,tsx}", "./src/components/**/*.tsx"],
    },
    // Allow public access through a Cloudflare quick tunnel.
    allowedHosts: [".trycloudflare.com"],
    // Docker Desktop on Windows doesn't propagate native filesystem change
    // events into the container for bind-mounted volumes, so Vite's default
    // watcher silently never fires and HMR goes stale after the container
    // starts (edits land on disk but the dev server never recompiles).
    // Polling works everywhere; only costs a bit of CPU. The 1,400 emoji
    // images never change and dist/ is build output, so they aren't polled.
    //
    // Polling stats every watched file on Node's small worker pool, which is also what the /api proxy needs for
    // each request, so the fewer files polled the faster every API call is. Only the app's own source and the
    // lesson tools are watched: stray copies that live in this folder (the "C:" folder, "nginx.conf;C"), build
    // output, tests and the 1,400 emoji images, which never change, are not.
    watch: {
      usePolling: true,
      interval: 400,
      binaryInterval: 3000,
      ignored: ["**/dist/**", "**/public/tools/shared/emoji/**", "**/C:/**", "**/nginx.conf;C/**", "**/tests/**", "**/*.tsbuildinfo"],
    },
  },
});
