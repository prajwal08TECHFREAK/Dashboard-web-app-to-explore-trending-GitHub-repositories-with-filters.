// Entry point for long-running hosts (Render, Railway, Fly, Docker, VPS).
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 8080;

createApp().listen(PORT, "0.0.0.0", () => {
  const tokenState = process.env.GITHUB_TOKEN ? "authenticated (5,000 req/hr)" : "anonymous (60 req/hr)";
  console.log(`RepoReach listening on 0.0.0.0:${PORT} — GitHub ${tokenState}`);
  if (!process.env.GITHUB_TOKEN) {
    console.log("Tip: set GITHUB_TOKEN to raise GitHub rate limits for public traffic.");
  }
});
