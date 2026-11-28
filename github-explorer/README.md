# RepoReach

**Explore trending open-source GitHub repositories — browse 28 categories, filter and sort, chart their momentum, and keep a private notebook of bookmarks and notes.**

A fast, dark-themed dashboard built on the public GitHub REST API. No account, no API key required.

---

## Features

**Discovery**
- Four presets: **Trending** (pushed this week), **Rising**, **New & Hot**, and **All Time**
- **28 categories** with real per-category queries — AI & data (LLM/AI, AI Agents, Machine Learning, Computer Vision, Data), hardware & systems (Hardware, Robotics, IoT/Embedded, Cloud, Kubernetes, Self-hosted, Observability), product & workflow (Web Dev, React, Mobile, Game Dev, Dev Tools, CLI, APIs, Databases, Documentation), and more (Design, Security, Blockchain, Rust, TypeScript, Python, Go)
- Debounced full-text search across names, descriptions, topics and languages
- Sort by stars, forks, recently updated, newest, or name
- Filters: language, minimum stars, last-pushed window, license, has-open-issues
- Grid and compact list views

**Analytics (Chart.js)**
- Language mix doughnut, stars-by-language bars, issue hotspots, and a log-scale stars-vs-forks engagement map — all reacting live to your filters
- Commit radar: real 52-week commit activity for flagship projects
- Per-repo drawer with a 52-week commit trend, 8-week momentum, and a 12-month histogram

**Your library**
- Bookmark any repository
- Private notes per repo with debounced auto-save
- Custom tags, plus tag filtering inside the library
- Export everything as JSON
- All data stays in your browser's `localStorage` — nothing is uploaded

**Resilience**
- Optional Node proxy server with an in-memory cache and optional `GITHUB_TOKEN`
- Falls back to a bundled snapshot of 693 real repositories if the GitHub API is unreachable
- Error boundaries so a failing chart can never blank the page

---

## Quick start

```bash
git clone https://github.com/<your-username>/reporeach.git
cd reporeach
npm install
npm run dev
```

Open <http://localhost:5173>.

**Full stack** (SPA + caching API proxy):

```bash
npm run prod     # = npm run build && npm start  → http://localhost:8080
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server on :5173 (proxies `/api` to :8080) |
| `npm run server` | Node API proxy + static host on :8080 |
| `npm run build` | Production build to `dist/` |
| `npm start` | Serve `dist/` + `/api` on :8080 |
| `npm run prod` | Build, then start |
| `npm run build:pages` | Build for GitHub Pages (sub-path aware) |
| `npm run build:standalone` | Single self-contained HTML file in `dist-standalone/` |

---

## Tech stack

React 18 · Vite 5 · Tailwind CSS 3 · Chart.js 4 (`react-chartjs-2`) · lucide-react · Express 4

---

## GitHub API

| Endpoint | Used for |
| --- | --- |
| `GET /search/repositories` | Presets, categories, search |
| `GET /repos/{owner}/{repo}/stats/commit_activity` | 52-week commit history |
| `GET /repos/{owner}/{repo}/stats/participation` | Weekly participation |
| `GET /rate_limit` | Quota meters in Settings |

Anonymous access allows 60 requests/hour and 10 searches/minute — enough for personal use. Add a token in ⚙ Settings, or set `GITHUB_TOKEN` on a server deployment, to raise that to 5,000/hour.

---

## Deployment

Full instructions live in **[DEPLOY.md](./DEPLOY.md)**.

- **GitHub Pages** — static, zero cost (see below)
- **Render / Railway / Fly / VPS** — uses the included `Dockerfile` or `render.yaml` (recommended for public traffic, because the proxy caches GitHub responses)
- **Vercel** — `vercel.json` + `api/index.js` included

---

## License

MIT
