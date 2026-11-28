// Generates a ready-to-serve GitHub Pages build into ./docs
//
// GitHub Pages serves static files only — it cannot compile JSX. This script
// produces a fully built bundle (hashed JS/CSS, correct base path) plus the
// extras Pages needs: .nojekyll and a 404.html SPA fallback.
//
// Usage:
//   node scripts/prepare-pages.mjs                 # base = /<repo-name>/
//   PAGES_BASE=/my-repo/ node scripts/prepare-pages.mjs
//
// Then commit ./docs and set Pages → Source = Deploy from a branch → main /docs

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const OUT = path.join(ROOT, "docs");

// Work out the sub-path GitHub will serve from.
// 1. explicit PAGES_BASE wins
// 2. otherwise derive from the git remote URL (…/owner/repo.git → /repo/)
// 3. otherwise fall back to /reporeach/
function detectRepoName() {
  try {
    const url = execSync("git config --get remote.origin.url", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
    const m = url.match(/\/([^/]+?)(?:\.git)?$/);
    if (m) return m[1];
  } catch {
    /* no git remote — fall through */
  }
  return "reporeach";
}

const repoName = detectRepoName();
// A repo named <user>.github.io is served from the domain root.
const base = process.env.PAGES_BASE || (repoName.endsWith(".github.io") ? "/" : `/${repoName}/`);

console.log(`Building for GitHub Pages`);
console.log(`  repo:  ${repoName}`);
console.log(`  base:  ${base}`);

// Build straight into ./docs
execSync(`npx vite build --base=${base} --outDir=docs --emptyOutDir`, {
  cwd: ROOT,
  stdio: "inherit",
  env: { ...process.env, GITHUB_PAGES: "true", PAGES_BASE: base },
});

// Pages specifics
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
console.log("  wrote docs/.nojekyll");

// SPA fallback: any unknown path returns the app shell
fs.copyFileSync(path.join(OUT, "index.html"), path.join(OUT, "404.html"));
console.log("  wrote docs/404.html");

// Sanity check the output actually references built assets
const html = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
const hasBundledScript = /<script[^>]+src="[^"]*\/assets\/[^"]+\.js"/.test(html);
const hasRawJsx = /src="\/src\/main\.jsx"/.test(html);

console.log("");
console.log(`  index.html references a built bundle: ${hasBundledScript ? "YES ✓" : "NO ✗"}`);
console.log(`  index.html references raw JSX:        ${hasRawJsx ? "YES ✗ (would blank)" : "NO ✓"}`);

if (!hasBundledScript || hasRawJsx) {
  console.error("\nBuild output looks wrong — aborting.");
  process.exit(1);
}

const files = fs.readdirSync(OUT).length;
console.log(`\nDone. ${files} entries in docs/ — commit it and set:`);
console.log("  Settings → Pages → Source: Deploy from a branch → main / docs");
