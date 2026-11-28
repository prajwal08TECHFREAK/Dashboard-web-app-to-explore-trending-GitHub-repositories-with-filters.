import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API proxy runs on :8080 (node server/index.js).
// In dev, Vite forwards /api/* there so the frontend stays same-origin.
const API_TARGET = process.env.API_TARGET || "http://localhost:8080";

// GitHub Pages serves project sites from https://<user>.github.io/<repo>/,
// so asset URLs must be prefixed. `build:pages` sets GITHUB_PAGES=true.
// Override the sub-path with PAGES_BASE=/my-repo/ if the repo name differs.
const PAGES_BASE = process.env.PAGES_BASE || "/reporeach/";
const base = process.env.GITHUB_PAGES ? PAGES_BASE : "/";

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    // If the production server isn't running, the frontend falls back to
    // calling GitHub directly from the browser, so the page still works.
    proxy: {
      "/api": {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/api": {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          charts: ["chart.js", "react-chartjs-2"],
          icons: ["lucide-react"],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
