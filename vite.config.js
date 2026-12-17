import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import searchHandler from "./api/search.js";

function searchApi() {
  return {
    name: "swap-search-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      server.middlewares.use("/api/search", (req, res, next) => {
        req.tavilyApiKey = env.TAVILY_API_KEY || process.env.TAVILY_API_KEY;
        Promise.resolve(searchHandler(req, res)).catch(next);
      });
    },
    configurePreviewServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      server.middlewares.use("/api/search", (req, res, next) => {
        req.tavilyApiKey = env.TAVILY_API_KEY || process.env.TAVILY_API_KEY;
        Promise.resolve(searchHandler(req, res)).catch(next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), searchApi()],
  resolve: {
    dedupe: ["three"],
  },
  server: {
    host: true,
    port: 3000,
    strictPort: false,
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  build: {
    target: "es2019",
    chunkSizeWarningLimit: 2000,
  },
});
