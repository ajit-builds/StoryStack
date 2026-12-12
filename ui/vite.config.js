import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_DATA_DIR = path.resolve(__dirname, "..", "data");

function serveRepoDataPlugin() {
  const attachDataMiddleware = (middlewares) => {
    middlewares.use("/data", (req, res, next) => {
      const cleanPath = (req.url || "").split("?")[0].replace(/^\/+/, "");
      if (!cleanPath || cleanPath.includes("..")) {
        return next();
      }
      const target = path.join(REPO_DATA_DIR, cleanPath);
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      if (target.endsWith(".json")) {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
      } else if (target.endsWith(".csv")) {
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
      }
      res.setHeader("Cache-Control", "no-store");
      fs.createReadStream(target).pipe(res);
    });
  };

  return {
    name: "storystack-repo-data",
    configureServer(server) {
      attachDataMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachDataMiddleware(server.middlewares);
    },
    closeBundle() {
      const distData = path.resolve(__dirname, "dist", "data");
      fs.mkdirSync(distData, { recursive: true });
      for (const file of fs.readdirSync(REPO_DATA_DIR)) {
        const src = path.join(REPO_DATA_DIR, file);
        if (fs.statSync(src).isFile()) {
          fs.copyFileSync(src, path.join(distData, file));
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serveRepoDataPlugin()],
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      allow: [path.resolve(__dirname, "..")],
    },
  },
});
