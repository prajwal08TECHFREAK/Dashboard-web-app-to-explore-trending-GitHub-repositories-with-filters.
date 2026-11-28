import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, ChevronDown, Flame, Rocket, Zap, Crown, LayoutGrid, Inbox, Loader2, Layers } from "lucide-react";

import { fetchTrending, fetchCategory, SNAPSHOT_META, PRESETS } from "./lib/github";
import { useLibrary } from "./lib/storage";
import { TOPIC_BY_ID, TOPIC_FILTERS, matchesTopic } from "./lib/topics";
import { useDebounced, useHotkeys } from "./hooks/useUtils";

import { ToastProvider, useToast } from "./components/Toast";
import Header from "./components/Header";
import Hero from "./components/Hero";
import AnalyticsSection from "./components/AnalyticsSection";
import FilterControls from "./components/FilterControls";
import CategoryBar from "./components/CategoryBar";
import RepoCard, { RepoCardSkeleton, EmptyState } from "./components/RepoCard";
import RepoDrawer from "./components/RepoDrawer";
import LibraryPanel from "./components/LibraryPanel";
import SettingsModal from "./components/SettingsModal";
import FeaturedStrip from "./components/FeaturedStrip";
import Footer from "./components/Footer";

const PRESET_TABS = [
  { id: "trending", label: "Trending", icon: Flame, hint: "pushed this week" },
  { id: "rising", label: "Rising", icon: Rocket, hint: "past year" },
  { id: "new", label: "New & Hot", icon: Zap, hint: "past 6 months" },
  { id: "all", label: "All Time", icon: Crown, hint: "30k+ stars" },
];

const DEFAULT_FILTERS = { minStars: 0, pushedWithin: 0, license: "", hasIssues: false };

function scoreRepos(items) {
  const maxStars = Math.max(1, ...items.map((r) => r.stargazers_count || 0));
  const maxForks = Math.max(1, ...items.map((r) => r.forks_count || 0));
  return (r) => {
    const starScore = Math.log10((r.stargazers_count || 0) + 1) / Math.log10(maxStars + 1);
    const forkScore = Math.log10((r.forks_count || 0) + 1) / Math.log10(maxForks + 1);
    const days = r.pushed_at ? (Date.now() - new Date(r.pushed_at).getTime()) / 864e5 : 3650;
    const freshness = Math.max(0, 1 - days / 180);
    return Math.round(Math.min(100, (starScore * 0.55 + forkScore * 0.2 + freshness * 0.25) * 100));
  };
}

const cmpStars = (a, b) => b.stargazers_count - a.stargazers_count;

function Dashboard() {
  const toast = useToast();
  const { saved, isSaved, toggleSave, setNote, addTag, removeTag, remove, clearAll } = useLibrary();

  // ----- data -----
  const [preset, setPreset] = useState("trending");
  const [category, setCategory] = useState(null);
  const [rawRepos, setRawRepos] = useState([]);
  const [source, setSource] = useState("live");
  const [via, setVia] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastSync, setLastSync] = useState(null);

  // ----- filters -----
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounced(query, 250);
  const [sort, setSort] = useState("stars");
  const [language, setLanguage] = useState("");
  const [topic, setTopic] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [view, setView] = useState("grid");
  const [showCount, setShowCount] = useState(24);

  // ----- ui -----
  const [drawerRepo, setDrawerRepo] = useState(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const searchRef = useRef(null);
  const requestRef = useRef(0);

  const load = useCallback(
    async (opts = {}) => {
      const { preset: p = preset, category: c = category, silent = false } = opts;
      const id = ++requestRef.current;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = c ? await fetchCategory(c, { perPage: 100 }) : await fetchTrending(p, { perPage: 100 });
        if (id !== requestRef.current) return;
        setRawRepos(res.items);
        setSource(res.source);
        setVia(res.via || null);
        setLastSync(new Date().toISOString());
        if (res.source === "snapshot" && res.reason && !silent) {
          toast.info(res.reason, { duration: 4000 });
        }
      } catch (e) {
        if (id !== requestRef.current) return;
        setError(e?.message || "Failed to load repositories");
        toast.error(e?.message || "Failed to load repositories");
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    },
    [preset, category, toast]
  );

  // load on preset / category change
  useEffect(() => {
    load({ preset, category });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, category]);

  // ----- derived data -----
  const languageCounts = useMemo(() => {
    const m = {};
    for (const r of rawRepos) if (r.language) m[r.language] = (m[r.language] || 0) + 1;
    return m;
  }, [rawRepos]);

  const scoreFn = useMemo(() => scoreRepos(rawRepos), [rawRepos]);

  const processed = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const topicFilter = topic ? TOPIC_BY_ID[topic] : null;

    let items = rawRepos.filter((r) => {
      if (language && r.language !== language) return false;
      if (topicFilter && !matchesTopic(r, topicFilter)) return false;
      if (filters.minStars && (r.stargazers_count || 0) < filters.minStars) return false;
      if (filters.pushedWithin) {
        const cutoff = Date.now() - filters.pushedWithin * 864e5;
        if (!r.pushed_at || new Date(r.pushed_at).getTime() < cutoff) return false;
      }
      if (filters.license && r.license?.spdx_id !== filters.license) return false;
      if (filters.hasIssues && !(r.open_issues_count > 0)) return false;
      if (q) {
        const hay = `${r.full_name} ${r.description || ""} ${(r.topics || []).join(" ")} ${r.language || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const cmp =
      {
        stars: cmpStars,
        forks: (a, b) => b.forks_count - a.forks_count,
        updated: (a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0),
        created: (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
        name: (a, b) => a.full_name.localeCompare(b.full_name),
      }[sort] || cmpStars;

    items = [...items].sort(cmp);

    const scored = items.map((r) => ({ repo: r, score: scoreFn(r) }));
    const ranks = new Map(
      [...scored].sort((a, b) => b.score - a.score).map((s, i) => [s.repo.full_name, i + 1])
    );
    return scored.map((s) => ({ ...s, rank: ranks.get(s.repo.full_name) }));
  }, [rawRepos, language, topic, filters, debouncedQuery, sort, scoreFn]);

  const visible = processed.slice(0, showCount);

  const activeFilterCount =
    (language ? 1 : 0) +
    (topic ? 1 : 0) +
    (filters.minStars ? 1 : 0) +
    (filters.pushedWithin ? 1 : 0) +
    (filters.license ? 1 : 0) +
    (filters.hasIssues ? 1 : 0);

  const resetAll = () => {
    setFilters(DEFAULT_FILTERS);
    setLanguage("");
    setTopic(null);
    setQuery("");
  };

  const handleToggleSave = (repo) => {
    const wasSaved = isSaved(repo.full_name);
    toggleSave(repo);
    if (wasSaved) {
      toast.info(`Removed ${repo.full_name} from library`);
    } else {
      toast.bookmark(`Saved ${repo.full_name} — add notes anytime.`, {
        action: { label: "Open library", onClick: () => setLibraryOpen(true) },
        duration: 3600,
      });
    }
  };

  const openRepo = (repo) => setDrawerRepo({ ...repo, owner: repo.owner || { login: repo.full_name?.split("/")[0] } });

  useHotkeys({
    onSlash: () => searchRef.current?.focus(),
    onEscape: () => {
      setDrawerRepo(null);
      setLibraryOpen(false);
      setSettingsOpen(false);
    },
    onB: () => setLibraryOpen((o) => !o),
  });

  const savedCount = Object.keys(saved).length;
  const categoryLabel = category ? TOPIC_BY_ID[category]?.label : null;

  return (
    <div className="min-h-screen">
      <Header
        ref={searchRef}
        query={query}
        onQueryChange={setQuery}
        onOpenLibrary={() => setLibraryOpen(true)}
        savedCount={savedCount}
        onOpenSettings={() => setSettingsOpen(true)}
        source={source}
        snapshotMeta={SNAPSHOT_META}
        lastSync={lastSync}
      />

      <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 lg:px-8">
        <Hero
          repos={processed.length ? processed.map((p) => p.repo) : rawRepos}
          source={source}
          snapshotMeta={SNAPSHOT_META}
          lastSync={lastSync}
        />

        {/* Preset tabs */}
        <div className="mt-7 flex flex-wrap items-center gap-2">
          <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">
            {PRESET_TABS.map((t) => {
              const Icon = t.icon;
              const active = !category && preset === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setCategory(null);
                    setPreset(t.id);
                  }}
                  title={PRESETS[t.id]?.hint}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-all ${
                    active
                      ? "bg-gradient-to-r from-teal-400/[0.16] to-emerald-400/[0.1] text-teal-200 ring-1 ring-teal-400/30"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                  }`}
                  aria-pressed={active}
                >
                  <Icon size={13} className={active ? "text-teal-300" : "text-slate-500"} />
                  {t.label}
                  <span className={`hidden text-[10px] sm:inline ${active ? "text-teal-300/60" : "text-slate-600"}`}>{t.hint}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => load({ silent: true })}
            disabled={loading}
            className="btn-ghost !h-9 !rounded-lg !px-2.5 !text-[12px]"
            title="Refresh data"
          >
            <RefreshCw size={13} className={loading ? "animate-spin text-teal-300" : ""} />
            Refresh
          </button>
          {error ? <span className="text-[11px] text-rose-300">{error}</span> : null}
        </div>

        {/* Category browser */}
        <div className="mt-3">
          <CategoryBar
            active={category}
            onSelect={(id) => {
              setCategory(id);
              if (id) {
                setTopic(null);
                setShowCount(24);
              }
            }}
            disabled={loading && !rawRepos.length}
          />
        </div>

        {/* Analytics */}
        <div className="mt-6">
          {loading && !rawRepos.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="card p-4">
                  <div className="skeleton mb-3 h-3 w-28" />
                  <div className="skeleton h-[220px] w-full rounded-xl" />
                </div>
              ))}
            </div>
          ) : (
            <AnalyticsSection repos={processed.map((p) => p.repo)} />
          )}
        </div>

        <FeaturedStrip source={source} />

        {/* Repository explorer */}
        <section id="explore" className="mt-9 scroll-mt-24">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-teal-400/80">
                {category ? <Layers size={11} /> : <LayoutGrid size={11} />} Repository explorer
              </div>
              <h2 className="flex items-center gap-2 text-[19px] font-bold tracking-tight text-white sm:text-[21px]">
                {categoryLabel ? (
                  <>
                    {categoryLabel}
                    <span className="rounded-md border border-teal-400/25 bg-teal-400/[0.08] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                      category
                    </span>
                  </>
                ) : query ? (
                  <>
                    Results for <span className="text-teal-300">“{query}”</span>
                  </>
                ) : (
                  `${PRESETS[preset]?.label || "Trending"} repositories`
                )}
              </h2>
            </div>
            <span className="hidden text-[11.5px] text-slate-500 sm:block">
              click any card for commit analytics, notes & tags
            </span>
          </div>

          <FilterControls
            sort={sort}
            onSort={setSort}
            language={language}
            onLanguage={setLanguage}
            languageCounts={languageCounts}
            topic={topic}
            onTopic={setTopic}
            filters={filters}
            onFiltersChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            view={view}
            onView={setView}
            resultCount={processed.length}
            activeFilterCount={activeFilterCount}
          />

          <div
            className={`mt-4 ${
              view === "grid" ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "flex flex-col gap-2"
            }`}
          >
            {loading && !rawRepos.length ? (
              [...Array(8)].map((_, i) => <RepoCardSkeleton key={i} />)
            ) : loading ? (
              <div className="col-span-full flex items-center justify-center gap-2 py-6 text-[12px] text-slate-500">
                <Loader2 size={14} className="animate-spin text-teal-400" />
                Loading {category ? categoryLabel : "repositories"}…
              </div>
            ) : null}

            {!loading || rawRepos.length
              ? visible.map(({ repo, score, rank }) => (
                  <RepoCard
                    key={repo.full_name}
                    repo={repo}
                    score={score}
                    rank={rank}
                    saved={isSaved(repo.full_name)}
                    hasNote={Boolean(saved[repo.full_name]?.note)}
                    onToggleSave={handleToggleSave}
                    onOpen={openRepo}
                    view={view}
                  />
                ))
              : null}

            {!loading && !processed.length ? <EmptyState query={debouncedQuery} onReset={resetAll} /> : null}
          </div>

          {processed.length > showCount ? (
            <div className="mt-5 flex justify-center">
              <button onClick={() => setShowCount((c) => c + 24)} className="btn-ghost !rounded-xl !px-5">
                <ChevronDown size={14} /> Show more ({processed.length - showCount} left)
              </button>
            </div>
          ) : processed.length > 0 ? (
            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-600">
              <Inbox size={12} /> all {processed.length} matching repositories shown
            </div>
          ) : null}
        </section>
      </main>

      <Footer />

      <RepoDrawer
        repo={drawerRepo}
        onClose={() => setDrawerRepo(null)}
        saved={drawerRepo ? isSaved(drawerRepo.full_name) : false}
        entry={drawerRepo ? saved[drawerRepo.full_name] : null}
        onToggleSave={handleToggleSave}
        onSetNote={setNote}
        onAddTag={addTag}
        onRemoveTag={removeTag}
      />

      <LibraryPanel
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        saved={saved}
        onRemove={remove}
        onClearAll={clearAll}
        onOpenRepo={(repo) => {
          setLibraryOpen(false);
          openRepo(repo);
        }}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} onOpenLibrary={() => clearAll()} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
