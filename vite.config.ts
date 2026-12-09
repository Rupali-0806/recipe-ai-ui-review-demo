import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createDemoApi } from "./demo/api.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  envPrefix: "UI_REVIEW_",
  plugins: [
    react(),
    {
      name: "ui-review-demo-api",
      configureServer(server) {
        server.middlewares.use(createDemoApi());
      },
      configurePreviewServer(server) {
        server.middlewares.use(createDemoApi());
      },
    },
  ],
  resolve: { alias: { "@": path.resolve(root, "src") } },
  server: { host: "127.0.0.1", port: 4180, strictPort: true, fs: { allow: [root] } },
  preview: { host: "127.0.0.1", port: 4180, strictPort: true },
});
