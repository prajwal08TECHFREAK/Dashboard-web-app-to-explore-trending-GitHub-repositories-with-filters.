import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API proxy runs on :8080 (node server/index.js).
// In dev, Vite forwards /api/* there so the frontend stays same-origin.
const API_TARGET = process.env.API_TARGET || "http://localhost:8080";

// Dev/preview entry. index.html in the repo root is the BUILT app so that
// GitHub Pages (which serves a branch folder directly) works with no config.
// The dev entry therefore lives in app.html.
const DEV_ENTRY = "app.html";

// In dev, Vite resolves "/" to index.html — but index.html is the prebuilt
// app. Rewrite the root request to the real dev entry so HMR works.
const serveDevEntry = {
  name: "serve-dev-entry",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === "/" || req.url === "/index.html" || req.url.startsWith("/?")) {
        req.url = "/" + DEV_ENTRY;
      }
      next();
    });
  },
};

export default defineConfig({
  base: "/",
  plugins: [react(), serveDevEntry],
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
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: DEV_ENTRY,
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          charts: ["chart.js", "react-chartjs-2"],
          icons: ["lucide-react"],
        },
      },
    },
  },
});
