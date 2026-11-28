// Production build.
//
// The Vite dev entry is app.html (index.html in the repo root is the BUILT
// app, so GitHub Pages works with zero configuration). Vite emits the HTML
// under the entry's own name, so this script renames dist/app.html →
// dist/index.html afterwards, which is what Express and every static host
// expect.

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const DIST = path.join(ROOT, "dist");

execSync("npx vite build", { cwd: ROOT, stdio: "inherit" });

const from = path.join(DIST, "app.html");
const to = path.join(DIST, "index.html");

if (fs.existsSync(from)) {
  fs.renameSync(from, to);
  console.log("  renamed dist/app.html → dist/index.html");
} else if (!fs.existsSync(to)) {
  console.error("\ndist/app.html was not produced — build failed.");
  process.exit(1);
}

const html = fs.readFileSync(to, "utf8");
if (!/assets\/[^"]+\.js/.test(html)) {
  console.error("\ndist/index.html does not reference a built bundle.");
  process.exit(1);
}
console.log("  dist/index.html verified ✓");
