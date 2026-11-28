// RepoReach GitHub API proxy + static host.
// - Keeps GITHUB_TOKEN server-side (visitors never see it)
// - In-memory TTL cache + request coalescing so N visitors share ONE upstream call
// - Serves the built SPA from ./dist

import express from "express";
import compression from "compression";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const API = "https://api.github.com";
const TOKEN = process.env.GITHUB_TOKEN || "";
const UA = "reporeach-explorer";

const TTL = {
  trending: 5 * 60 * 1000,
  category: 10 * 60 * 1000,
  search: 5 * 60 * 1000,
  analytics: 30 * 60 * 1000,
};

// ---------------------------------------------------------------------------
// Cache with stale-while-error semantics + in-flight coalescing
// ---------------------------------------------------------------------------
const cache = new Map(); // key -> { value, expires }
const inflight = new Map(); // key -> Promise
const stats = { hits: 0, misses: 0, staleServed: 0, upstreamErrors: 0 };

function cacheRead(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  return entry;
}

async function cached(key, ttl, producer) {
  const entry = cacheRead(key);
  if (entry && entry.expires > Date.now()) {
    stats.hits += 1;
    return { value: entry.value, cacheState: "hit" };
  }

  // share one upstream request between concurrent identical requests
  if (inflight.has(key)) {
    const value = await inflight.get(key);
    stats.hits += 1;
    return { value, cacheState: "coalesced" };
  }

  stats.misses += 1;
  const promise = (async () => {
    try {
      const value = await producer();
      cache.set(key, { value, expires: Date.now() + ttl });
      return value;
    } catch (err) {
      // upstream failed — serve stale data if we have any
      const stale = cache.get(key);
      if (stale) {
        stats.staleServed += 1;
        return stale.value;
      }
      throw err;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  const value = await promise;
  return { value, cacheState: entry ? "stale" : "miss" };
}

// ---------------------------------------------------------------------------
// GitHub client
// ---------------------------------------------------------------------------
class UpstreamError extends Error {
  constructor(message, status, kind) {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

async function gh(pathname, { signal } = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": UA,
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

  let res;
  try {
    res = await fetch(`${API}${pathname}`, { headers, signal });
  } catch (e) {
    throw new UpstreamError("GitHub unreachable", 0, "network");
  }

  if (!res.ok) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const reset = res.headers.get("x-ratelimit-reset");
    if ((res.status === 403 || res.status === 429) && remaining === "0") {
      const wait = reset ? Math.max(1, Math.ceil(Number(reset) - Date.now() / 1000)) : null;
      stats.upstreamErrors += 1;
      throw new UpstreamError(
        `GitHub rate limit reached${wait ? ` (resets in ~${Math.ceil(wait / 60)} min)` : ""}`,
        429,
        "rate_limit"
      );
    }
    stats.upstreamErrors += 1;
    throw new UpstreamError(`GitHub responded ${res.status}`, res.status, "upstream");
  }
  return res.json();
}

function trimRepo(item) {
  return {
    id: item.id,
    name: item.name,
    full_name: item.full_name,
    owner: { login: item.owner?.login, avatar_url: item.owner?.avatar_url },
    html_url: item.html_url,
    description: item.description,
    language: item.language,
    topics: item.topics || [],
    stargazers_count: item.stargazers_count,
    forks_count: item.forks_count,
    open_issues_count: item.open_issues_count,
    subscribers_count: item.subscribers_count ?? null,
    created_at: item.created_at,
    updated_at: item.updated_at,
    pushed_at: item.pushed_at,
    license: item.license ? { spdx_id: item.license.spdx_id, name: item.license.name } : null,
    homepage: item.homepage,
    archived: item.archived,
    fork: item.fork,
    size: item.size,
    default_branch: item.default_branch || "main",
  };
}

// ---------------------------------------------------------------------------
// Query builders (allowlisted — never pass raw user input into search syntax)
// ---------------------------------------------------------------------------
const PRESETS = {
  trending: { days: 7, minStars: 2000, sort: "stars" },
  rising: { createdDays: 365, minStars: 800, sort: "stars" },
  new: { createdDays: 183, minStars: 300, sort: "stars" },
  all: { minStars: 30000, sort: "stars" },
};

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
}

export function buildPresetQuery(preset) {
  const p = PRESETS[preset] || PRESETS.trending;
  const parts = [`stars:>${p.minStars}`];
  if (p.days) parts.push(`pushed:>${isoDaysAgo(p.days)}`);
  if (p.createdDays) parts.push(`created:>${isoDaysAgo(p.createdDays)}`);
  parts.push("fork:false", "archived:false");
  return parts.join(" ");
}

const CATEGORIES = {
  ai: { query: "topic:llm stars:>300" },
  agents: { query: "topic:ai-agents stars:>100" },
  ml: { query: "topic:machine-learning stars:>500" },
  vision: { query: "topic:computer-vision stars:>300" },
  data: { query: "topic:data stars:>500" },

  hardware: { query: "topic:hardware stars:>100" },
  robotics: { query: "topic:robotics stars:>100" },
  iot: { query: "topic:iot stars:>100" },
  cloud: { query: "topic:cloud stars:>500" },
  kubernetes: { query: "topic:kubernetes stars:>1000" },
  selfhosted: { query: "topic:self-hosted stars:>1000" },
  observability: { query: "topic:observability stars:>300" },

  webdev: { query: "topic:webdev stars:>300" },
  react: { query: "topic:react stars:>1000" },
  mobile: { query: "topic:mobile stars:>500" },
  games: { query: "topic:game-development stars:>200" },
  devtools: { query: "topic:developer-tools stars:>500" },
  cli: { query: "topic:cli stars:>500" },
  api: { query: "topic:api stars:>500" },
  database: { query: "topic:database stars:>500" },
  docs: { query: "topic:documentation stars:>300" },

  design: { query: "topic:design-system stars:>300" },
  security: { query: "topic:security stars:>500" },
  blockchain: { query: "topic:blockchain stars:>300" },
  rust: { query: "language:Rust stars:>2000" },
  typescript: { query: "language:TypeScript stars:>5000" },
  python: { query: "language:Python stars:>5000" },
  go: { query: "language:Go stars:>2000" },
};

function sanitizeText(input, max = 80) {
  return String(input || "")
    .replace(/[\u0000-\u001f]/g, " ")
    .slice(0, max)
    .trim();
}

function quoteTerm(term) {
  // keep GitHub search syntax meaningful but strip anything that could break out
  const cleaned = term.replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? `"${cleaned}"` : "";
}

export function buildSearchQuery({ q, language, minStars, pushedWithin, license }) {
  const parts = [];
  const text = sanitizeText(q, 80);
  if (text) {
    // allow explicit qualifiers like topic:rust / language:go, otherwise treat as free text
    if (/^[a-z-]+:\S+$/i.test(text) || /\btopic:|language:|user:|org:/i.test(text)) {
      parts.push(text);
    } else {
      const quoted = quoteTerm(text);
      if (quoted) parts.push(quoted);
    }
  } else {
    parts.push("stars:>1000");
  }

  const allowedLangs = /^[A-Za-z0-9+#.\-\s]{1,40}$/;
  if (language && allowedLangs.test(language)) parts.push(`language:"${language}"`);

  const stars = Number(minStars);
  if (Number.isFinite(stars) && stars > 0) parts.push(`stars:>=${Math.min(stars, 1000000)}`);

  const days = Number(pushedWithin);
  if (Number.isFinite(days) && days > 0) parts.push(`pushed:>${isoDaysAgo(Math.min(days, 3650))}`);

  const allowedLicenses = ["MIT", "Apache-2.0", "GPL-3.0", "BSD-3-Clause", "MPL-2.0", "AGPL-3.0"];
  if (license && allowedLicenses.includes(license)) parts.push(`license:${license}`);

  parts.push("fork:false", "archived:false");
  return parts.join(" ");
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(compression());

  const publicCache = (seconds) => (req, res, next) => {
    res.setHeader("Cache-Control", `public, max-age=${seconds}, stale-while-revalidate=${seconds * 2}`);
    next();
  };

  app.get("/api/health", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({
      ok: true,
      authenticated: Boolean(TOKEN),
      uptime_seconds: Math.round(process.uptime()),
      cache_entries: cache.size,
      stats,
    });
  });

  app.get("/api/trending", publicCache(120), async (req, res, next) => {
    try {
      const preset = String(req.params.preset || req.query.preset || "trending");
      if (!PRESETS[preset]) return res.status(400).json({ error: "Unknown preset" });
      const perPage = Math.min(Math.max(Number(req.query.per_page) || 100, 1), 100);
      const page = Math.min(Math.max(Number(req.query.page) || 1, 1), 10);
      const q = buildPresetQuery(preset);
      const key = `trending:${preset}:${perPage}:${page}`;

      const { value, cacheState } = await cached(key, TTL.trending, async () => {
        const data = await gh(
          `/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=${perPage}&page=${page}`
        );
        return {
          items: (data.items || []).filter((r) => !r.fork).map(trimRepo),
          total: data.total_count,
          query: q,
        };
      });

      res.setHeader("X-Cache", cacheState);
      res.json({ ...value, source: "live", preset });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/category", publicCache(300), async (req, res, next) => {
    try {
      const id = String(req.query.id || "");
      const cat = CATEGORIES[id];
      if (!cat) return res.status(400).json({ error: "Unknown category" });
      const perPage = Math.min(Math.max(Number(req.query.per_page) || 100, 1), 100);
      const key = `category:${id}:${perPage}`;

      const { value, cacheState } = await cached(key, TTL.category, async () => {
        const data = await gh(
          `/search/repositories?q=${encodeURIComponent(cat.query)}&sort=stars&order=desc&per_page=${perPage}`
        );
        return {
          items: (data.items || []).filter((r) => !r.fork).map(trimRepo),
          total: data.total_count,
          query: cat.query,
        };
      });

      res.setHeader("X-Cache", cacheState);
      res.json({ ...value, source: "live", category: id });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/search", publicCache(120), async (req, res, next) => {
    try {
      const q = buildSearchQuery({
        q: req.query.q,
        language: req.query.language,
        minStars: req.query.minStars,
        pushedWithin: req.query.pushedWithin,
        license: req.query.license,
      });
      const sort = ["stars", "forks", "updated"].includes(String(req.query.sort)) ? String(req.query.sort) : "stars";
      const perPage = Math.min(Math.max(Number(req.query.per_page) || 50, 1), 100);
      const key = `search:${q}:${sort}:${perPage}`;

      const { value, cacheState } = await cached(key, TTL.search, async () => {
        const data = await gh(
          `/search/repositories?q=${encodeURIComponent(q)}&sort=${sort}&order=desc&per_page=${perPage}`
        );
        return {
          items: (data.items || []).filter((r) => !r.fork).map(trimRepo),
          total: data.total_count,
          query: q,
        };
      });

      res.setHeader("X-Cache", cacheState);
      res.json({ ...value, source: "live" });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/analytics", publicCache(900), async (req, res, next) => {
    try {
      const fullName = sanitizeText(req.query.repo, 120);
      if (!/^[\w.-]+\/[\w.-]+$/.test(fullName)) return res.status(400).json({ error: "Invalid repo" });
      const key = `analytics:${fullName.toLowerCase()}`;

      const { value, cacheState } = await cached(key, TTL.analytics, async () => {
        const base = `/repos/${fullName}`;
        let activity = await gh(`${base}/stats/commit_activity`);
        if (!Array.isArray(activity)) {
          // 202 = GitHub is computing stats; retry once
          await new Promise((r) => setTimeout(r, 1200));
          activity = await gh(`${base}/stats/commit_activity`);
        }
        const participation = await gh(`${base}/stats/participation`).catch(() => null);
        return {
          commit_activity: Array.isArray(activity)
            ? activity.map((w) => ({ week: w.week, total: w.total, days: w.days }))
            : null,
          participation: participation?.all || null,
        };
      });

      res.setHeader("X-Cache", cacheState);
      res.json({ ...value, source: "live" });
    } catch (err) {
      next(err);
    }
  });

  // ---- error handler: always JSON so the SPA can fall back cleanly ----
  app.use("/api", (err, req, res, next) => {
    const status = err.status === 404 ? 404 : err.kind === "rate_limit" ? 429 : 502;
    res.status(status).json({
      error: err.message || "Upstream error",
      kind: err.kind || "unknown",
      fallback: true,
    });
  });

  // ---- static SPA (skipped on serverless platforms that host assets themselves) ----
  if (!process.env.VERCEL) {
    const dist = path.join(ROOT, "dist");
    app.use(
      express.static(dist, {
        maxAge: "1y",
        setHeaders: (res, filePath) => {
          if (filePath.endsWith("index.html")) res.setHeader("Cache-Control", "no-cache");
        },
      })
    );
    app.get("*", (req, res) => res.sendFile(path.join(dist, "index.html")));
  }

  return app;
}

export default createApp;
