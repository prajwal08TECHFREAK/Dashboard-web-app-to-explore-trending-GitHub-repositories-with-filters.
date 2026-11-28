# Deploying RepoReach publicly

This document is the "make it live" runbook. The app has a **Node backend** (`server/`) that proxies the GitHub API, caches responses in memory, and serves the built React SPA. That proxy is what makes it safe for public traffic.

---

## Why the backend matters

| | Without proxy (static hosting) | With the included proxy |
| --- | --- | --- |
| GitHub quota used | **per visitor IP** (60 req/hr each) | **one shared server quota** |
| Typical upstream calls | 1 per visitor per view | ~1 per 5 minutes per view |
| Token exposure | token lives in each visitor's browser | token stays server-side |
| Behaviour under load | visitors hit rate limits | served from cache in ~3 ms |

Measured locally: cold request **3.4 s** → cached request **3 ms** (`X-Cache: hit`). Cache TTLs are 5 min (trending/search), 10 min (categories), 30 min (repo analytics), and stale data is served if GitHub is down.

> A static deploy still works — the frontend transparently falls back to calling GitHub directly from the browser, then to the bundled 693-repo snapshot. It's just not built for a crowd.

---

## Option A — Render (recommended, free tier, no CLI)

1. Push this folder to a GitHub repo.
2. In [Render](https://render.com) → **New** → **Blueprint** → pick the repo. It reads `render.yaml` automatically.
   - Or manually: **New → Web Service**, build command `npm ci && npm run build`, start command `npm start`.
3. **Add the token (important):** Dashboard → your service → *Environment* → add `GITHUB_TOKEN`.
4. Deploy. Render gives you `https://reporeach-xxxx.onrender.com`.

`render.yaml` already sets `healthCheckPath: /api/health`, so bad deploys won't go live.

**Note:** free instances sleep after 15 min idle; the first request after that takes ~30 s to wake. The paid "Starter" plan avoids this.

---

## Option B — Railway / Fly.io / any Docker host

A production `Dockerfile` is included (multi-stage, non-root, has a healthcheck):

```bash
docker build -t reporeach .
docker run -p 8080:8080 -e GITHUB_TOKEN=github_pat_xxx reporeach
```

- **Railway:** New Project → Deploy from repo → it detects the Dockerfile. Add `GITHUB_TOKEN` in Variables.
- **Fly.io:** `fly launch` (uses the Dockerfile), then `fly secrets set GITHUB_TOKEN=...`.
- **Any VPS:** `docker compose up -d` behind Nginx/Caddy, or run `npm ci && npm run build && npm start` under systemd/PM2.

---

## Option C — Vercel (serverless)

`vercel.json` + `api/index.js` are included; the Express app is exported as a serverless function.

1. Import the repo at [vercel.com/new](https://vercel.com/new).
2. Settings → Environment Variables → add `GITHUB_TOKEN` (Production + Preview).
3. Deploy.

Caveat: serverless has no shared memory, so the cache is per-instance and resets on cold start. It still works well for moderate traffic; a long-running host (A/B) caches better.

---

## Option D — GitHub Pages (free static hosting)

A dedicated, step-by-step guide is in **[GITHUB-PAGES.md](./GITHUB-PAGES.md)** — including the bundled GitHub Actions workflow, sub-path configuration, custom domains and troubleshooting.

```bash
npm run build:pages   # sub-path aware
```

For other static hosts (Netlify, S3, Cloudflare Pages):

```bash
npm run build         # outputs dist/
```

No backend on static hosting, so:
- Visitors call GitHub directly (60 req/hr per IP).
- Each visitor can add their own token in ⚙ Settings.
- If GitHub is blocked or rate-limited, the app serves its bundled snapshot.

---

## Getting a free token (do this)

1. Go to <https://github.com/settings/tokens?type=beta> → **Generate new token** (fine-grained).
2. No scopes needed — public read is enough. Set an expiry.
3. Paste it as the `GITHUB_TOKEN` environment variable on your host (never in the repo).

This lifts the server from **60 → 5,000 requests/hour**. Combined with the cache, that comfortably serves thousands of daily visitors.

---

## Verifying a deployment

```bash
curl https://your-domain/api/health
# {"ok":true,"authenticated":true,"uptime_seconds":42,"cache_entries":6,"stats":{...}}

curl -I "https://your-domain/api/trending?preset=trending" | grep -i x-cache
# X-Cache: hit        <- caching is working
```

Then open the site and check ⚙ Settings — it should show **Server proxy active** with live cache stats.

---

## Operational notes

- **Cache is in-memory.** Restarting the server clears it (harmless — it refills on demand). To persist across restarts, swap the `Map` in `server/app.js` for Redis; the `cached()` helper is the only place to touch.
- **`/api/health`** is intentionally unauthenticated and small — use it for uptime monitors.
- **Query inputs are allowlisted.** Search terms are length-capped and quote-escaped; language/license values are validated against fixed lists, so the proxy can't be used to run arbitrary GitHub queries or burn quota.
- **Scaling:** one instance handles a lot because of the cache. If you outgrow it, put Redis behind the cache and/or add instances behind a load balancer — the app is stateless apart from that cache.
- **Custom domain:** Render/Railway/Vercel all let you attach one; no app changes required.
