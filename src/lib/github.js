// Data layer.
// 1. Tries the RepoReach backend proxy (/api/*) — has a server-side cache + optional token.
// 2. If no backend answers, calls GitHub directly from the browser (dev / static hosting).
// 3. If both fail, serves the bundled real-data snapshot so the dashboard never goes blank.

import snapshotData from "../data/snapshot.json";
import analyticsData from "../data/analytics.json";
import { TOPIC_BY_ID, matchesTopic } from "./topics.js";

const API = "https://api.github.com";
const TOKEN_KEY = "reporeach.github.token";
const PROXY_BASE = "/api";
const PROXY_TIMEOUT = 6000;

export const SNAPSHOT_META = {
  capturedAt: snapshotData?.captured_at || null,
  count: snapshotData?.count || snapshotData?.repos?.length || 0,
  analyticsCapturedAt: analyticsData?.captured_at || null,
};

// null = not probed yet, true/false = proxy availability
let proxyAvailable = null;

export function proxyStatus() {
  return proxyAvailable;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token.trim());
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class GitHubError extends Error {
  constructor(message, status, kind) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
    this.kind = kind; // "rate_limit" | "auth" | "not_found" | "network" | "unknown"
  }
}

// ---------------------------------------------------------------------------
// Proxy fetch (same-origin, cached, token-less for the visitor)
// ---------------------------------------------------------------------------
const CAN_USE_PROXY = typeof window !== "undefined" && window.location.protocol !== "file:";
// Pages opened from the local filesystem (file://) cannot reach a backend; go straight to bundled data.
const CAN_ONLINE = CAN_USE_PROXY;

async function proxyFetch(path, { signal } = {}) {
  if (!CAN_USE_PROXY) throw new GitHubError("No backend (static file)", 0, "no_proxy");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PROXY_TIMEOUT);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(`${PROXY_BASE}${path}`, {
      signal: ctrl.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = new GitHubError(body.error || `Proxy error ${res.status}`, res.status, body.kind || "unknown");
      err.body = body;
      throw err;
    }
    proxyAvailable = true;
    return res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// ---------------------------------------------------------------------------
// Direct GitHub fetch (fallback when no backend is deployed)
// ---------------------------------------------------------------------------
async function ghFetch(path, { signal } = {}) {
  const token = getStoredToken();
  const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API}${path}`, { headers, signal });
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    throw new GitHubError("Network error — GitHub could not be reached.", 0, "network");
  }

  if (!res.ok) {
    let msg = `GitHub API error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) msg = body.message;
    } catch {
      /* ignore */
    }
    const remaining = res.headers.get("x-ratelimit-remaining");
    const reset = res.headers.get("x-ratelimit-reset");
    if ((res.status === 403 || res.status === 429) && remaining === "0") {
      const mins = reset ? Math.max(1, Math.ceil((Number(reset) * 1000 - Date.now()) / 60000)) : null;
      throw new GitHubError(
        `GitHub rate limit reached${mins ? ` — resets in ~${mins} min` : ""}. Showing offline snapshot instead.`,
        403,
        "rate_limit"
      );
    }
    if (res.status === 401) throw new GitHubError("Token rejected by GitHub. Check it in Settings.", 401, "auth");
    if (res.status === 404) throw new GitHubError("Repository not found.", 404, "not_found");
    throw new GitHubError(msg, res.status, "unknown");
  }
  return res.json();
}

function normalise(items) {
  return (items || []).filter((r) => !r.fork);
}

// ---------------------------------------------------------------------------
// Discovery presets
// ---------------------------------------------------------------------------
export const PRESETS = {
  trending: { label: "Trending", hint: "popular repos pushed this week", sort: "stars" },
  rising: { label: "Rising", hint: "young repos gaining traction", sort: "stars" },
  new: { label: "New & Hot", hint: "created in the last 6 months", sort: "stars" },
  all: { label: "All Time", hint: "highest starred projects ever", sort: "stars" },
};

function snapshotForPreset(preset) {
  const repos = snapshotData?.repos || [];
  let items;
  if (preset === "all") items = repos;
  else if (preset === "rising") items = repos.filter((r) => new Date(r.created_at) > Date.now() - 365 * 864e5);
  else if (preset === "new") items = repos.filter((r) => new Date(r.created_at) > Date.now() - 183 * 864e5);
  else items = repos.filter((r) => new Date(r.pushed_at) > Date.now() - 14 * 864e5);
  if (!items.length) items = repos;
  return items;
}

/**
 * Trending repositories for a preset.
 * @returns {Promise<{items: Array, total: number, source: "live"|"snapshot", via?: "proxy"|"direct"}>}
 */
export async function fetchTrending(preset = "trending", { perPage = 100, signal } = {}) {
  // 1) backend proxy
  if (CAN_USE_PROXY && proxyAvailable !== false) {
    try {
      const data = await proxyFetch(`/trending?preset=${encodeURIComponent(preset)}&per_page=${perPage}`, { signal });
      return { items: normalise(data.items), total: data.total, source: "live", via: "proxy" };
    } catch (e) {
      if (e?.name === "AbortError") throw e;
      if (e?.kind !== "rate_limit") proxyAvailable = false;
      else throw e; // proxy reachable but upstream limited -> surface to UI (snapshot used below)
    }
  }

  // 2) direct GitHub
  if (!CAN_ONLINE) {
    const items = snapshotForPreset(preset).slice(0, perPage);
    return { items, total: items.length, source: "snapshot", reason: "Offline preview — showing bundled snapshot" };
  }

  try {
    const days = preset === "trending" ? 7 : null;
    const since = new Date(Date.now() - (days || 365) * 864e5).toISOString().slice(0, 10);
    let q;
    if (preset === "trending") q = `stars:>2000 pushed:>${since}`;
    else if (preset === "rising") q = `created:>${since} stars:>800`;
    else if (preset === "new") q = `created:>${since} stars:>300`;
    else q = `stars:>30000`;
    const data = await ghFetch(
      `/search/repositories?q=${encodeURIComponent(`${q} fork:false archived:false`)}&sort=stars&order=desc&per_page=${perPage}`,
      { signal }
    );
    return { items: normalise(data.items).map((r) => ({ ...r, _queries: [preset] })), total: data.total_count, source: "live", via: "direct" };
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    // 3) bundled snapshot
    const items = snapshotForPreset(preset).slice(0, perPage);
    return { items, total: items.length, source: "snapshot", reason: e?.message || "GitHub unavailable" };
  }
}

/**
 * Category browse — server-side query per category (real categories, not client-side filtering).
 */
export async function fetchCategory(categoryId, { perPage = 100, signal } = {}) {
  if (CAN_USE_PROXY && proxyAvailable !== false) {
    try {
      const data = await proxyFetch(`/category?id=${encodeURIComponent(categoryId)}&per_page=${perPage}`, { signal });
      return { items: normalise(data.items), total: data.total, source: "live", via: "proxy" };
    } catch (e) {
      if (e?.name === "AbortError") throw e;
      if (e?.kind !== "rate_limit") proxyAvailable = false;
      else throw e;
    }
  }
  // without a backend, fall back to the snapshot filtered client-side
  const repos = snapshotData?.repos || [];
  const f = TOPIC_BY_ID[categoryId];
  const items = f ? repos.filter((r) => matchesTopic(r, f)) : repos;
  return { items: items.slice(0, perPage), total: items.length, source: "snapshot" };
}

/**
 * Free-text search with optional refinements.
 */
export async function searchRepos(text, { language, minStars, pushedWithin, license, signal } = {}) {
  const t = (text || "").trim();

  if (CAN_USE_PROXY && proxyAvailable !== false) {
    try {
      const params = new URLSearchParams({ q: t, per_page: "50" });
      if (language) params.set("language", language);
      if (minStars) params.set("minStars", String(minStars));
      if (pushedWithin) params.set("pushedWithin", String(pushedWithin));
      if (license) params.set("license", license);
      const data = await proxyFetch(`/search?${params}`, { signal });
      return { items: normalise(data.items), total: data.total, source: "live", via: "proxy" };
    } catch (e) {
      if (e?.name === "AbortError") throw e;
      if (e?.kind !== "rate_limit") proxyAvailable = false;
      else throw e;
    }
  }

  // direct client-side search (works because the app filters locally as a fallback)
  const repos = snapshotData?.repos || [];
  const q = t.toLowerCase();
  const items = repos.filter((r) => {
    if (!q) return true;
    const hay = `${r.full_name} ${r.description || ""} ${(r.topics || []).join(" ")} ${r.language || ""}`.toLowerCase();
    return hay.includes(q);
  });
  return { items: items.slice(0, 50), total: items.length, source: "snapshot" };
}

/**
 * Per-repo commit analytics (proxy first, then direct, then captured stats).
 */
export async function fetchRepoAnalytics(fullName, { signal } = {}) {
  const snap = analyticsData?.by_repo?.[fullName];

  if (CAN_USE_PROXY && proxyAvailable !== false) {
    try {
      const data = await proxyFetch(`/analytics?repo=${encodeURIComponent(fullName)}`, { signal });
      if (data?.commit_activity) {
        return { commit_activity: data.commit_activity, participation: data.participation, source: "live", via: "proxy" };
      }
    } catch (e) {
      if (e?.name === "AbortError") throw e;
      if (e?.kind !== "rate_limit") proxyAvailable = false;
    }
  }

  try {
    let ca = await ghFetch(`/repos/${fullName}/stats/commit_activity`, { signal });
    if (ca && !Array.isArray(ca)) ca = null;
    const part = await ghFetch(`/repos/${fullName}/stats/participation`, { signal }).catch(() => null);
    if (Array.isArray(ca)) {
      return {
        commit_activity: ca.map((w) => ({ week: w.week, total: w.total, days: w.days })),
        participation: part?.all || snap?.participation || null,
        source: "live",
        via: "direct",
      };
    }
  } catch (e) {
    if (e?.name === "AbortError") throw e;
  }

  if (snap?.commit_activity) {
    return { commit_activity: snap.commit_activity, participation: snap.participation || null, source: "snapshot" };
  }
  return null;
}

export async function fetchRateLimit() {
  if (CAN_USE_PROXY && proxyAvailable !== false) {
    try {
      const health = await proxyFetch("/health");
      proxyAvailable = true;
      return { mode: "proxy", authenticated: health.authenticated, ...health };
    } catch {
      /* fall through */
    }
  }
  try {
    const data = await ghFetch("/rate_limit");
    return { mode: "direct", core: data?.resources?.core || null, search: data?.resources?.search || null };
  } catch {
    return null;
  }
}
