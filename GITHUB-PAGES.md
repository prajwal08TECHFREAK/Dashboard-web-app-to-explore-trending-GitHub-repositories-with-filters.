# Deploying RepoReach to GitHub Pages

GitHub Pages serves **static files only**. It cannot compile JSX, run Vite, or execute `/src/main.jsx`. If you point Pages at the repository root, the browser requests raw `.jsx` source, fails, and you get a **blank white page**.

This guide covers the one correct setup and the ways it commonly goes wrong.

---

## Quick answer

```bash
npm run build:pages     # produces ./docs — prebuilt, sub-path aware
git add docs && git commit -m "Build Pages output" && git push
```

Then in your repo: **Settings → Pages → Source: Deploy from a branch → `main` → `/docs`**.

That's it.

---

## What `npm run build:pages` does

It runs `scripts/prepare-pages.mjs`, which:

1. Detects your repo name from the git remote and sets the correct sub-path (`/<repo-name>/`)
2. Builds into `docs/` — hashed JS/CSS bundles, not raw source
3. Writes `docs/.nojekyll` so Jekyll doesn't strip files beginning with `_`
4. Writes `docs/404.html` (a copy of the app shell) so deep links work
5. **Self-checks** the output and fails loudly if `index.html` still points at `/src/main.jsx`

You can override the sub-path: `PAGES_BASE=/my-repo/ npm run build:pages`

---

## Why the blank screen happens

| Cause | Symptom | Fix |
| --- | --- | --- |
| **Pages set to repo root** | 404 on `/src/main.jsx`, blank screen | Use `/docs` as the source folder |
| **Wrong `base`** | 404 on `/assets/*.js`, blank screen | Let `build:pages` detect it, or set `PAGES_BASE` |
| **Missing `.nojekyll`** | Assets under `_`-prefixed folders 404 | Generated automatically |
| **Pages source is "GitHub Actions" but workflow publishes nothing** | Deploy succeeds, site blank | Switch to branch deploy, or fix the workflow |
| **`<user>.github.io` repo** | Blank at domain root | Base must be `/`, not `/repo/` |

The build script detects the `<user>.github.io` case automatically.

---

## Setting it up, step by step

### 1. Build and commit

```bash
npm install
npm run build:pages
git add docs
git commit -m "Build GitHub Pages output"
git push
```

### 2. Point Pages at docs

Repo → **Settings** → **Pages** → *Build and deployment*

- **Source**: *Deploy from a branch*
- **Branch**: `main`
- **Folder**: `/docs`

Click **Save**. The site appears at `https://<user>.github.io/<repo>/` within a minute or two.

### 3. Optional — keep docs in sync automatically

`.github/workflows/deploy-pages.yml` is included. On every push to `main` it rebuilds `docs/` and commits it back, so you never run step 1 by hand.

It requires write permission, which the workflow already declares:

```yaml
permissions:
  contents: write
```

---

## Alternative — the single file

If you want zero build pipeline and zero sub-path risk:

```bash
npm run build:standalone       # → dist-standalone/index.html
```

Copy that file to the repo root, rename it `index.html`, and set Pages to **main / (root)**. Everything is inlined, so it works from any path with no asset requests. The trade-off: it's a 1.1 MB file and runs offline against the bundled snapshot rather than live GitHub data.

---

## Verifying a deployment

Open DevTools → Network, reload, and check:

- `index.html` → **200**
- `assets/*.js` → **200** (several files)
- No request for `src/main.jsx`
- No 404s

If you see `src/main.jsx` being requested, Pages is serving the source root — change the folder to `/docs`.

You can also check the built output locally:

```bash
npm run build:pages
npx serve docs          # serve at /, assets still resolve
```

---

## Custom domain

1. Add a file `docs/CNAME` containing your domain:
   ```
   reporeach.example.com
   ```
2. At your DNS provider add a `CNAME` record pointing to `<user>.github.io`
3. Settings → Pages → enable **Enforce HTTPS**

With a custom domain the site is served from the root, so build with:

```bash
PAGES_BASE=/ npm run build:pages
```

---

## What works on Pages

| Feature | Works |
| --- | --- |
| Browse, search, filter, categories | Yes |
| All charts and analytics | Yes |
| Bookmarks, notes, tags (localStorage) | Yes |
| Live GitHub data | Yes — per-visitor rate limits (60/hour) |
| Bundled snapshot fallback | Yes |
| Server-side caching | No — needs the Node proxy |

For public traffic, deploy the Node proxy instead — see [DEPLOY.md](./DEPLOY.md). It caches GitHub responses so all visitors share one quota.
