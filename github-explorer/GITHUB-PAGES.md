# Deploying RepoReach to GitHub Pages

GitHub Pages is free static hosting. It has **no backend**, so the app calls the GitHub API directly from each visitor's browser. That works well, with two limits worth knowing up front:

- **60 GitHub requests/hour per visitor IP** (10 searches/minute)
- Each visitor can raise their own limit by adding a token in ⚙ Settings
- If GitHub is unreachable or rate-limited, the app serves its bundled snapshot of 693 repositories — it never goes blank

If you expect real traffic, use the Node proxy instead (see [DEPLOY.md](./DEPLOY.md)) — it caches responses so visitors share one quota.

---

## Option 1 — Automatic (GitHub Actions) — recommended

The repo ships with `.github/workflows/deploy-pages.yml`, which builds and publishes on every push to `main`.

### Steps

1. **Push the project to GitHub.**

   ```bash
   git init
   git add .
   git commit -m "RepoReach: GitHub repository explorer"
   git branch -M main
   git remote add origin https://github.com/<your-username>/reporeach.git
   git push -u origin main
   ```

2. **Enable Pages.**
   Repo → **Settings** → **Pages** → under *Build and deployment* set **Source** to **GitHub Actions**.

3. **Wait for the workflow.**
   The **Actions** tab shows the deploy. When it finishes, your site is live at:

   ```
   https://<your-username>.github.io/reporeach/
   ```

That's it. The workflow handles the sub-path automatically by reading the repository name.

### Why the sub-path matters

Project sites are served from `https://<user>.github.io/<repo>/`, not the domain root. If asset URLs point at `/assets/...` they 404 and you get a **blank white page**. The build sets `base` accordingly:

```bash
npm run build:pages
# internally: GITHUB_PAGES=true vite build  (base = /reporeach/)
```

**If your repository has a different name**, either let the workflow set it (it passes `PAGES_BASE` automatically) or override manually:

```bash
PAGES_BASE=/my-repo-name/ npm run build:pages
```

### Special case: `<username>.github.io` repository

If you name the repo exactly `<your-username>.github.io`, the site is served from the domain root and needs `base = "/"`. Override it:

```bash
PAGES_BASE=/ npm run build:pages
```

Or edit the workflow's `env` block:

```yaml
env:
  PAGES_BASE: /
```

---

## Option 2 — Manual (no Actions)

Build locally and push the output to a `gh-pages` branch.

```bash
npm install

# Build with the correct sub-path
PAGES_BASE=/reporeach/ npm run build

# .nojekyll stops GitHub from ignoring files starting with "_"
touch dist/.nojekyll

# SPA fallback so deep links work
cp dist/index.html dist/404.html

# Publish
npx gh-pages -d dist
```

Then set **Settings → Pages → Source** to *Deploy from a branch* → branch `gh-pages`, folder `/ (root)`.

Install the helper first if needed: `npm i -D gh-pages`

---

## Option 3 — Single file (simplest of all)

No build pipeline, no sub-path issues, no Actions:

```bash
npm run build:standalone
# → dist-standalone/index.html — one self-contained file
```

Rename it to `index.html`, commit it to the repo root (or a `/docs` folder), and point Pages at that. Everything is inlined, so it works from any path.

---

## Checklist

| Check | Why |
| --- | --- |
| `base` matches your repo path | Otherwise assets 404 → blank page |
| `.nojekyll` present | Jekyll strips files/folders beginning with `_` |
| `404.html` copied from `index.html` | Deep links resolve to the SPA |
| Pages source set to **GitHub Actions** (or `gh-pages` branch) | Otherwise nothing publishes |
| Custom domain? | Add a `CNAME` file to `dist/` (the workflow can copy it) |

---

## Custom domain

1. Add a `CNAME` file containing your domain:

   ```bash
   echo "reporeach.example.com" > dist/CNAME
   ```

2. In the workflow, add a step after the build:

   ```yaml
   - name: Add CNAME
     run: echo "reporeach.example.com" > dist/CNAME
   ```

3. At your DNS provider, point a `CNAME` record at `<your-username>.github.io`.

4. Enable **Enforce HTTPS** in Settings → Pages.

With a custom domain the site is at the root, so build with `PAGES_BASE=/`.

---

## Troubleshooting

**Blank white page after deploy**
Usually a `base` mismatch. Open DevTools → Network and look for 404s on `/assets/*`. Fix by rebuilding with the right `PAGES_BASE`.

**Works locally, breaks on Pages**
Same cause: `npm run dev` always uses `/`, while Pages serves from a sub-path. Always test with `npm run build:pages && npm run preview`.

**"404 — There isn't a GitHub Pages site here"**
Pages isn't enabled, or the workflow hasn't finished. Check Settings → Pages and the Actions tab.

**Live badge says "Offline snapshot"**
Expected on Pages when GitHub's rate limit is hit or a corporate network blocks `api.github.com`. The app keeps working with bundled data. Visitors can add a token in ⚙ Settings.

**Rate limited quickly**
That's the 60/hour anonymous limit. Either add a token per visitor, or deploy with the Node proxy ([DEPLOY.md](./DEPLOY.md)) so requests are cached server-side.

---

## What works on Pages

| Feature | Works? |
| --- | --- |
| Browse, search, filter, sort, categories | Yes |
| All charts and analytics | Yes |
| Bookmarks, notes, tags (localStorage) | Yes |
| Live data from GitHub | Yes, subject to per-visitor rate limits |
| Bundled snapshot fallback | Yes |
| Server-side caching | No — needs the Node proxy |
| Shared `GITHUB_TOKEN` | No — each visitor brings their own |
