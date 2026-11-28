# Deploying RepoReach to GitHub Pages

**`index.html` in the repository root is already the finished app.** It is a single self-contained file with all JavaScript and CSS inlined — no build step, no asset paths, no configuration.

---

## The 10-second version

1. Push the repo to GitHub.
2. **Settings → Pages → Source: Deploy from a branch → `main` → `/ (root)`**
3. Save.

Live at `https://<user>.github.io/<repo>/`.

That's genuinely it. No build workflow, no `docs/` folder, no sub-path to configure.

---

## Why it works from any path

Normal Vite builds emit separate files:

```html
<script src="/assets/index-abc123.js"></script>
```

On a project site that must become `/my-repo/assets/index-abc123.js`. Getting it wrong → 404 → **blank white screen**. This is the single most common cause of a blank GitHub Pages deploy.

RepoReach avoids the problem entirely by inlining everything:

```html
<script type="module">/* entire app + all CSS in here */</script>
```

There is no path to get wrong, so it works from:

- `https://<user>.github.io/<repo>/` — any repo name, any depth
- a custom domain root
- a subfolder
- **your local filesystem** — just double-click the file

This matters more than it sounds: browsers refuse to load external ES modules over `file://` (they treat it as origin `null`). A multi-file build therefore *cannot* be tested by double-clicking. A single-file build can — so if it opens locally, it will work deployed.

---

## What's in the box

| File | Purpose |
| --- | --- |
| `index.html` | **The deployed app.** 1.1 MB, fully self-contained |
| `reporeach.html` | Identical copy, convenient for sharing/embedding |
| `app.html` | Vite **dev** entry (loads `/src/main.jsx`). Not a website — never deploy this |
| `docs/index.html` | Identical copy, for anyone who prefers `main /docs` as the source |
| `scripts/prepare-pages.mjs` | Regenerates all of the above from `src/` |

`docs/` exists purely as an alternative source folder. You do **not** need it if you use `main / (root)`.

---

## You do not need a GitHub Actions workflow

The old advice was to build in Actions and deploy the artifact. That adds failure modes: wrong artifact path, Pages set to the wrong source, permissions, sub-path base.

Here the built file is committed. Pages serves it statically. Nothing to misconfigure.

`.github/workflows/deploy-pages.yml` still exists, but it only **rebuilds** `index.html` when you change `src/` — it isn't needed for deploying. If you'd rather build locally:

```bash
npm run build:pages     # regenerates index.html, reporeach.html and docs/
git add index.html reporeach.html docs
git commit -m "Rebuild app"
git push
```

---

## Verify before you push

Double-click `index.html`. If the dashboard loads, the deployment will load.

What you should see: dark background, "RepoReach" in the header, 28 category buttons, repository cards, four charts.

If you instead see **"This is the unbuilt source template"** — that means you opened `app.html` (the dev entry), not `index.html`.

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| "This is the unbuilt source template" | Pages is serving `app.html` or you opened it directly | Set the Pages folder to `/ (root)` so `index.html` is served |
| Blank white screen | An older footer-only build was deployed | Re-run `npm run build:pages`, commit `index.html`, push |
| 404 at every path | Pages not enabled, or wrong branch | Settings → Pages → select `main` and `/ (root)` |
| Page loads but no data | Anonymous GitHub rate limit (60/hour) | Expected; the bundled snapshot of 693 repos is used automatically |
| Changes don't appear | Browser cache | Hard reload (Ctrl/Cmd + Shift + R) |

---

## Custom domain

1. Add `CNAME` in the repo root containing your domain
2. DNS: `CNAME` record → `<user>.github.io`
3. Settings → Pages → **Enforce HTTPS**

No rebuild needed — the file contains no absolute URLs, so it works unchanged at a domain root.

---

## What works on Pages

| Feature | Works |
| --- | --- |
| Browse, search, filters, all 28 categories | Yes |
| Every chart + fullscreen chart view | Yes |
| Bookmarks, notes, tags (localStorage) | Yes |
| Live GitHub data | Yes — 60 requests/hour per visitor (anonymous) |
| Bundled snapshot fallback (693 repos) | Yes |
| Shared server-side cache | No — requires the Node proxy |

For public traffic use the Node proxy instead: see [DEPLOY.md](./DEPLOY.md).
