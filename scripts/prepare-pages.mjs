// Generates a GitHub Pages build into ./docs
//
// Two rules drove this design:
//
//  1. GitHub Pages serves static files only — it cannot compile JSX.
//  2. Browsers refuse to load external ES modules over file:// (origin "null"),
//     so a multi-file build physically cannot run when opened by double-click.
//
// Therefore docs/ is built as a SINGLE self-contained HTML file: every module
// and stylesheet is inlined. That makes docs/index.html work:
//
//   https://user.github.io/<repo>/        ✓  (GitHub Pages)
//   file:///…/docs/index.html             ✓  (double-click)
//   anything/docs/index.html              ✓  (any folder, any depth)
//
// No base path, no sub-path bugs, no missing-asset 404s.

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const OUT = path.join(ROOT, "docs");

console.log("Building GitHub Pages output (single self-contained file)");

execSync("npx vite build --config vite.standalone.config.js --base=./ --outDir=docs --emptyOutDir", {
  cwd: ROOT,
  stdio: "inherit",
  env: { ...process.env, GITHUB_PAGES: "true", PAGES_BASE: "./" },
});

const indexFile = path.join(OUT, "index.html");
if (!fs.existsSync(indexFile)) {
  console.error("\ndocs/index.html was not produced — aborting.");
  process.exit(1);
}

// Pages specifics
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
console.log("  wrote docs/.nojekyll");

fs.copyFileSync(indexFile, path.join(OUT, "404.html"));
console.log("  wrote docs/404.html");

// ---- Validate ----
const html = fs.readFileSync(indexFile, "utf8");
const sizeKB = Math.round(html.length / 1024);

const externalScripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
const externalStyles = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]);
const hasRawJsx = /src="\/src\/main\.jsx"/.test(html);
const hasInlineBundle = /<script type="module"[^>]*>/.test(html);
const hasRootDiv = /id="root"/.test(html);

console.log("");
console.log(`  size:                    ${sizeKB} KB`);
console.log(`  external script files:   ${externalScripts.length === 0 ? "0 ✓ (fully inlined)" : externalScripts.join(", ")}`);
console.log(`  external stylesheets:    ${externalStyles.length === 0 ? "0 ✓ (fully inlined)" : externalStyles.join(", ")}`);
console.log(`  inline app bundle:       ${hasInlineBundle ? "YES ✓" : "NO ✗"}`);
console.log(`  #root mount point:       ${hasRootDiv ? "YES ✓" : "NO ✗"}`);
console.log(`  raw JSX referenced:      ${hasRawJsx ? "YES ✗" : "NO ✓"}`);

if (externalScripts.length || externalStyles.length || hasRawJsx || !hasInlineBundle || !hasRootDiv) {
  console.error("\nOutput is not self-contained — aborting.");
  process.exit(1);
}

// Keep the repo-root index.html and reporeach.html in sync — root index.html is
// what GitHub Pages serves when the source is "main / (root)".
fs.copyFileSync(indexFile, path.join(ROOT, "index.html"));
fs.copyFileSync(indexFile, path.join(ROOT, "reporeach.html"));
console.log("\n  synced index.html + reporeach.html in the repo root");

console.log("\nDone. Fully self-contained:");
console.log("  • Pages source 'main / (root)'  → serves index.html directly  ✓ recommended");
console.log("  • Pages source 'main /docs'    → serves docs/index.html        ✓ also works");
console.log("  • Double-click index.html or docs/index.html — works with no server");
