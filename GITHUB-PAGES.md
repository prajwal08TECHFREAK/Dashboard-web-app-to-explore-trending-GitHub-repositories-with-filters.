# Deploying RepoReach to GitHub Pages

RepoReach builds to a **single self-contained HTML file**. There are no asset paths to get wrong, no sub-path configuration, and nothing that can 404 — which is what caused the earlier blank screen.

---

## Quick answer

```bash
npm run build:pages          # writes docs/index.html (all JS + CSS inlined)
git add docs && git commit -m "Build Pages output" && git push
```

Then: **Settings → Pages → Source: Deploy from a branch → `main` → `/docs`** → Save.

Live at `https://<user>.github.io/<repo>/` in a minute or two.

---

## Why it was blank before

Three separate traps, all avoided now:

| Trap | What happened | Fix |
| --- | --- | --- |
| **Pages served the repo root** | Browser requested `/src/main.jsx`. That is raw JSX — browsers cannot execute it, so React never mounted and `<div id="root">` stayed empty → **white screen** | Build output goes to `docs/`, which Pages serves instead |
| **External ES modules over `file://`** | Browsers block module scripts from `origin "null"`, so a multi-file build could never run by double-clicking | Everything is inlined into one file |
| **Wrong `base` / sub-path** | Assets requested from `/assets/…` while the site lived at `/repo/` → 404 → white screen | No external assets at all, so no path to get wrong |

The old `index.html` in the repo root is the **Vite dev entry**. It is not a website — it only works when a Vite dev server compiles `/src/main.jsx` on the fly. Pointing Pages at it can never work.

---

## What `npm run build:pages` does

Runs `scripts/prepare-pages.mjs`, which:

1. Builds with `vite-plugin-singlefile` — every module and stylesheet inlined
2. Writes the result to `docs/index.html` (~1.1 MB)
3. Writes `docs/.nojekyll` so GitHub doesn't strip underscore-prefixed paths
4. Writes `docs/404.html` (same file) so deep links and refreshes work
5. **Validates its own output** and aborts if any external script, stylesheet, or raw JSX reference survives

Example output:

```
  size:                    1091 KB
  external script files:   0 ✓ (fully inlined)
  external stylesheets:    0 ✓ (fully inlined)
  inline app bundle:       YES ✓
  raw JSX referenced:      NO ✓
```

---

## Step by step

### 1. Build and commit

```bash
npm install
npm run build:pages
git add docs
git commit -m "Build GitHub Pages output"
git push
```

`docs/` must be committed — it is not in `.gitignore`.

### 2. Enable Pages

Repo → **Settings** → **Pages** → *Build and deployment*

- **Source**: *Deploy from a branch*
- **Branch**: `main`
- **Folder**: `/docs`

**Save.** Do not choose "GitHub Actions" unless you intend to use the included workflow.

### 3. Keep it fresh (optional)

`.github/workflows/deploy-pages.yml` rebuilds and commits `docs/` on every push to `main`. It only needs `contents: write`.

---

## Alternative — skip Pages entirely

`reporeach.html` in the repo root is **the same self-contained file**. Anyone can:

- download it and double-click it — no server, no install
- host it anywhere — Netlify drop, a USB stick, email attachment

It even works with **no internet connection**, falling back to the bundled snapshot of 693 repositories.

---

## Verifying a deployment

Open the site, then DevTools → Network → reload:

- One request for the HTML document and nothing else under `assets/`
- **No** request for `src/main.jsx`
- No 404s

If you see `src/main.jsx` requested, Pages is serving the repo root — change the folder to `/docs`.

Test locally without any server:

```bash
npm run build:pages
open docs/index.html        # macOS   (start / xdg-open on Windows/Linux)
```

If that renders, the deployment will render.

---

## Custom domain

1. Add `docs/CNAME` containing your domain:
   ```
   reporeach.example.com
   ```
2. Add a `CNAME` DNS record at your provider pointing to `<user>.github.io`
3. Settings → Pages → enable **Enforce HTTPS**

No rebuild needed — the file has no absolute URLs, so it works from a custom domain root unchanged.

---

## What works on Pages

| Feature | Works |
| --- | --- |
| Browse, search, filter, all 28 categories | Yes |
| Every chart and the fullscreen chart view | Yes |
| Bookmarks, notes, tags (localStorage) | Yes |
| Live GitHub data | Yes — anonymous limits (60 requests/hour per visitor) |
| Bundled snapshot fallback | Yes |
| Shared server-side caching | No — needs the Node proxy |

For public traffic, deploy the Node proxy instead — see [DEPLOY.md](./DEPLOY.md). It caches GitHub responses so all visitors share one quota.
