# RepoReach

**Discover the open-source projects worth your attention.**

A dark-themed dashboard for exploring trending GitHub repositories — browse 28 categories, filter and sort, chart momentum, and keep a private notebook of bookmarks and notes.

Built on the public GitHub REST API. No account, no API key, no sign-up.

> **Just want to use it?** Open **`index.html`** in the repo root — a single self-contained file with the entire app inlined. Double-click it and it runs, no install, no server, no build step. It works offline against a bundled snapshot of 693 repositories.

---

## Why RepoReach

GitHub's own trending page is a fixed list. RepoReach lets you interrogate the ecosystem instead:

- **Browse by category**, not just a global top-25 — 28 real server-side queries spanning AI, hardware, systems, web, and languages
- **Chart the data**, not just read numbers — see language distribution, issue hotspots, and stars-vs-forks outliers for whatever slice you've filtered to
- **Keep notes as you research** — bookmark repos, write private notes, tag them, and export the lot

---

## Features

### Discovery

- **Four presets**: Trending (pushed this week) · Rising (created this year) · New & Hot (past 6 months) · All Time
- **28 categories** with genuine per-category API queries:

  | Group | Categories |
  | --- | --- |
  | AI & data | LLM/AI · AI Agents · Machine Learning · Computer Vision · Data |
  | Hardware & systems | Hardware · Robotics · IoT/Embedded · Cloud · Kubernetes · Self-hosted · Observability |
  | Product & workflow | Web Dev · React · Mobile · Game Dev · Dev Tools · CLI · APIs · Databases · Documentation |
  | Community & languages | Design · Security · Blockchain · Rust · TypeScript · Python · Go |

- **Debounced search** across names, descriptions, topics, and languages
- **Sort** by stars, forks, recently updated, newest, or name
- **Filters**: language, minimum stars, last-pushed window, license, has-open-issues
- **Grid and list views**

### Analytics

Every chart recalculates against your current filters:

- Language mix doughnut · Stars by language · Issue hotspots · Engagement map (stars vs forks, log scale)
- **Expand any chart** to a full-screen view for detailed inspection
- **Commit radar** — real 52-week commit activity for flagship projects
- **Per-repo drawer** — 52-week commit trend, 8-week momentum, 12-month histogram

### Your library

- Bookmark repositories
- Private notes per repo, auto-saved as you type
- Custom tags with tag filtering
- Export everything as JSON
- **Everything stays in your browser's `localStorage`** — no backend, no account, nothing uploaded

### Resilience

- Falls back to a bundled snapshot of **693 real repositories** if the GitHub API is unreachable or rate-limited — the dashboard never goes blank
- Error boundaries isolate failures so one broken chart can't take down the page
- Optional Node proxy server with response caching for public deployments

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

That's it — no `.env` file needed. The app calls GitHub directly with anonymous limits (60 requests/hour).

### Run with the caching proxy

For real traffic, the proxy caches GitHub responses so all visitors share one quota:

```bash
npm run prod          # build + serve on http://localhost:8080
```

To develop against the proxy with hot reload, use two terminals:

```bash
npm run server        # API on :8080
npm run dev           # UI on :5173, proxies /api → :8080
```

### No install: the prebuilt files

These are **single self-contained builds** — all JavaScript and CSS inlined into one 1.1 MB file:

| File | Purpose |
| --- | --- |
| `index.html` | The deployed app — this is what GitHub Pages serves |
| `reporeach.html` | Identical copy, convenient for sharing |
| `docs/index.html` | Identical copy, for a `main /docs` Pages setup |

Open any of them directly:

```bash
open index.html          # macOS
start index.html         # Windows
xdg-open index.html      # Linux
```

No server, no build step, and it runs **fully offline** against the bundled snapshot — which is also why it works on `file://`, where multi-file builds cannot (browsers block external ES modules from origin `null`).

Regenerate after changing `src/`:

```bash
npm run build:pages          # rebuilds index.html, reporeach.html and docs/
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server on `:5173` |
| `npm run server` | API proxy + static host on `:8080` |
| `npm run build` | Production build to `dist/` (multi-file, for the Node server) |
| `npm start` | Serve `dist/` and `/api` on `:8080` |
| `npm run prod` | `build` then `start` |
| `npm run build:pages` | Rebuild `index.html`, `reporeach.html`, `docs/` (single self-contained file) |
| `npm run build:standalone` | Single self-contained HTML file in `dist-standalone/` |

---

## Project structure

```
reporeach/
├── index.html                  ★ The deployed app — self-contained, 1.1 MB (commit this)
├── reporeach.html              Identical copy for sharing
├── app.html                    Vite dev entry (loads /src/main.jsx) — do not deploy
├── docs/index.html             Identical copy, for a main /docs Pages setup
├── scripts/                    build.mjs (rename) + prepare-pages.mjs (single-file build)
├── src/
│   ├── App.jsx                 Dashboard state: presets, categories, filters, sorting
│   ├── components/             UI components
│   │   ├── Header · Hero · CategoryBar · FilterControls
│   │   ├── RepoCard · RepoDrawer · LibraryPanel · SettingsModal
│   │   ├── AnalyticsSection · Charts · FeaturedStrip
│   │   └── Modal · Toast · Avatar · Brand · ErrorBoundary
│   ├── lib/
│   │   ├── github.js           API client: proxy → direct → snapshot fallback
│   │   ├── storage.js          Bookmarks, notes, tags (localStorage)
│   │   ├── chartTheme.js       Shared Chart.js scales and dataset builders
│   │   ├── languages.js        Language colors and aggregation
│   │   ├── topics.js           28 category definitions
│   │   └── format.js           Number, date, relative-time helpers
│   ├── hooks/useUtils.js       Debounce, hotkeys, in-view, dismiss
│   └── data/                   Bundled snapshot + commit analytics
├── server/                     Express API proxy (cache, coalescing, allowlisting)
├── api/index.js                Vercel serverless entry
├── .github/workflows/          GitHub Pages deployment
├── Dockerfile                  Production image
├── render.yaml                 Render blueprint
├── vercel.json                 Vercel config
├── DEPLOY.md                   Deployment runbook
└── GITHUB-PAGES.md             GitHub Pages guide
```

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18 |
| Build | Vite 5 |
| Styling | Tailwind CSS 3 |
| Charts | Chart.js 4 via `react-chartjs-2` |
| Icons | lucide-react |
| Server (optional) | Express 4 |

---

## GitHub API usage

| Endpoint | Purpose |
| --- | --- |
| `GET /search/repositories` | Presets, categories, search |
| `GET /repos/{owner}/{repo}/stats/commit_activity` | 52-week commit history |
| `GET /repos/{owner}/{repo}/stats/participation` | Weekly participation |
| `GET /rate_limit` | Quota meters in Settings |

**Anonymous limits:** 60 requests/hour, 10 searches/minute.

**With a token:** 5,000 requests/hour. Add one in ⚙ Settings (stored locally in your browser), or set a server-side `GITHUB_TOKEN` for a deployment.

Server-side queries are allowlisted — search terms are length-capped and escaped, and language/license values are validated against fixed lists — so the proxy can't be used to run arbitrary queries against your quota.

---

## Deployment

**→ Full instructions in [DEPLOY.md](./DEPLOY.md)**

| Platform | Best for | Setup |
| --- | --- | --- |
| **GitHub Pages** | Free, simple, static | Push, then Settings → Pages → **main / (root)**. Works instantly — see [GITHUB-PAGES.md](./GITHUB-PAGES.md) |
| **Render** | Public traffic (recommended) | `render.yaml` blueprint |
| **Railway / Fly / VPS** | Public traffic | `Dockerfile` included |
| **Vercel** | Serverless | `vercel.json` + `api/index.js` |

> **Which should I pick?** GitHub Pages is free and effortless, but every visitor burns their own GitHub quota (60/hour). For anything beyond a demo, use Render or Docker — the included proxy caches responses, so a few upstream calls serve everyone.

> ✅ **GitHub Pages:** `index.html` in the repo root is already the finished, self-contained app. Just set **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**. No workflow, no build step, no sub-path config. Details in [GITHUB-PAGES.md](./GITHUB-PAGES.md).

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` | Focus search |
| `B` | Toggle library |
| `Esc` | Close drawer or modal |

---

## Data & privacy

- No telemetry, no analytics, no tracking
- No account required
- Bookmarks, notes, tags, and filters live in your browser's `localStorage` and are never transmitted
- The only network calls are to the GitHub API (or your own deployment's proxy)

---

## Contributing

Issues and pull requests are welcome. For substantial changes, open an issue first so we can agree on the approach.

Please make sure `npm run build` succeeds before opening a PR.

---

## License

MIT — see [LICENSE](./LICENSE).

Repository metadata is provided by the [GitHub REST API](https://docs.github.com/en/rest) and belongs to its respective owners.
