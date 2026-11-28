import React, { memo } from "react";
import {
  Star,
  GitFork,
  CircleDot,
  Eye,
  Bookmark,
  BookmarkCheck,
  StickyNote,
  ExternalLink,
  Scale,
  ArrowUpRight,
  Activity,
  Clock3,
} from "lucide-react";
import { formatCount, formatFull, timeAgo, formatDate } from "../lib/format";
import { languageColor } from "../lib/languages";
import Avatar from "./Avatar";

function Metric({ icon: Icon, value, title, className = "" }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 font-mono text-[11.5px] tabular-nums text-slate-400 ${className}`}
    >
      <Icon size={12.5} className="text-slate-500" strokeWidth={2} />
      {value}
    </span>
  );
}

function ScoreBar({ score, rank }) {
  const heat = score > 96 ? "from-amber-300 to-orange-400" : score > 75 ? "from-teal-300 to-emerald-400" : "from-sky-400 to-violet-400";
  return (
    <div className="flex items-center gap-2" title={`Popularity score ${Math.round(score)} / 100 relative to this selection`}>
      <div className="h-1 w-14 overflow-hidden rounded-full bg-white/[0.07]">
        <div className={`h-full rounded-full bg-gradient-to-r ${heat}`} style={{ width: `${Math.max(6, score)}%` }} />
      </div>
      <span className="font-mono text-[10px] text-slate-500">#{rank}</span>
    </div>
  );
}

export const RepoCard = memo(function RepoCard({
  repo,
  rank,
  score,
  saved,
  hasNote,
  onToggleSave,
  onOpen,
  view = "grid",
}) {
  const color = languageColor(repo.language);
  const list = view === "list";

  const stop = (e) => e.stopPropagation();

  return (
    <article
      onClick={() => onOpen(repo)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(repo);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open details for ${repo.full_name}`}
      className={`card group relative flex cursor-pointer flex-col overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400/25 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 ${
        list ? "gap-2 !p-3.5" : ""
      } ${saved ? "!border-violet-400/25" : ""}`}
    >
      {/* top accent line */}
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `linear-gradient(90deg, transparent, ${color}90, transparent)` }}
      />

      {/* header row */}
      <div className="flex items-start gap-3">
        <Avatar src={repo.owner?.avatar_url} name={repo.owner?.login} size={list ? 30 : 34} rounded="rounded-lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[11px] text-slate-500">
            <span className="truncate">{repo.owner?.login}</span>
            <span className="text-slate-700">/</span>
          </div>
          <h3 className="truncate text-[14.5px] font-semibold leading-tight text-slate-100 transition-colors group-hover:text-teal-200">
            {repo.name}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {hasNote ? (
            <span title="You have notes on this repo" className="grid h-7 w-7 place-items-center text-amber-300/90">
              <StickyNote size={13} />
            </span>
          ) : null}
          <button
            onClick={(e) => {
              stop(e);
              onToggleSave(repo);
            }}
            className={`grid h-7 w-7 place-items-center rounded-lg transition-all ${
              saved
                ? "text-violet-300 hover:bg-violet-400/10"
                : "text-slate-500 hover:bg-white/10 hover:text-slate-200"
            }`}
            title={saved ? "Remove from library" : "Save to library (bookmark + notes)"}
            aria-label={saved ? `Remove ${repo.full_name} from library` : `Save ${repo.full_name} to library`}
            aria-pressed={saved}
          >
            {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          </button>
        </div>
      </div>

      {/* description */}
      <p
        className={`mt-2.5 text-[12.5px] leading-relaxed text-slate-400 ${
          list ? "line-clamp-1" : "line-clamp-2 min-h-[2.6em]"
        }`}
        title={repo.description || ""}
      >
        {repo.description || <span className="italic text-slate-600">No description provided.</span>}
      </p>

      {/* topics */}
      {repo.topics?.length ? (
        <div className="mt-2.5 flex flex-wrap gap-1 overflow-hidden" style={{ maxHeight: list ? 22 : 44 }}>
          {repo.topics.slice(0, list ? 3 : 4).map((t) => (
            <span key={t} className="topic-chip">
              {t}
            </span>
          ))}
          {repo.topics.length > (list ? 3 : 4) ? (
            <span className="inline-flex items-center px-1 text-[10.5px] text-slate-500">+{repo.topics.length - (list ? 3 : 4)}</span>
          ) : null}
        </div>
      ) : (
        <div className="mt-2.5 h-[22px]" />
      )}

      {list ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-300">
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            {repo.language || "Unknown"}
          </span>
          <Metric icon={Star} value={formatCount(repo.stargazers_count)} title={`${formatFull(repo.stargazers_count)} stars`} />
          <Metric icon={GitFork} value={formatCount(repo.forks_count)} title={`${formatFull(repo.forks_count)} forks`} />
          <Metric
            icon={CircleDot}
            value={formatCount(repo.open_issues_count)}
            title={`${formatFull(repo.open_issues_count)} open issues & PRs`}
          />
          <Metric icon={Clock3} value={timeAgo(repo.pushed_at)} title={`Last push ${formatDate(repo.pushed_at)}`} />
          {repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? (
            <span className="text-[10.5px] text-slate-500">{repo.license.spdx_id}</span>
          ) : null}
          <div className="ml-auto flex items-center gap-2">
            <ScoreBar score={score} rank={rank} />
          </div>
        </div>
      ) : (
        <>
          {/* language + metrics */}
          <div className="mt-3 flex items-center gap-3 border-t border-white/[0.06] pt-3">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-300">
              <span className="h-2 w-2 rounded-full ring-2 ring-white/5" style={{ background: color }} />
              {repo.language || "Unknown"}
            </span>
            <Metric icon={Star} value={formatCount(repo.stargazers_count)} title={`${formatFull(repo.stargazers_count)} stars`} />
            <Metric icon={GitFork} value={formatCount(repo.forks_count)} title={`${formatFull(repo.forks_count)} forks`} />
            <Metric
              icon={CircleDot}
              value={formatCount(repo.open_issues_count)}
              title={`${formatFull(repo.open_issues_count)} open issues & PRs`}
            />
            {repo.subscribers_count ? (
              <Metric icon={Eye} value={formatCount(repo.subscribers_count)} title={`${formatFull(repo.subscribers_count)} watchers`} />
            ) : null}
          </div>

          {/* footer */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-[10.5px] text-slate-500">
              <span className="inline-flex shrink-0 items-center gap-1" title={`Last push ${formatDate(repo.pushed_at)}`}>
                <Clock3 size={10.5} /> {timeAgo(repo.pushed_at)}
              </span>
              {repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? (
                <span className="inline-flex items-center gap-1 truncate" title={repo.license.name}>
                  <Scale size={10.5} /> {repo.license.spdx_id}
                </span>
              ) : null}
            </div>
            <ScoreBar score={score} rank={rank} />
          </div>

          {/* hover quick actions */}
          <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100">
            <button
              onClick={(e) => {
                stop(e);
                onOpen(repo);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-400/30 bg-ink-900/90 px-2 py-1 text-[10.5px] font-medium text-teal-200 backdrop-blur hover:bg-teal-400/15"
              title="View analytics"
            >
              <Activity size={11} /> analytics
            </button>
            <a
              href={repo.html_url}
              target="_blank"
              rel="noreferrer noopener"
              onClick={stop}
              className="grid h-6 w-6 place-items-center rounded-lg border border-white/10 bg-ink-900/90 text-slate-300 backdrop-blur hover:bg-white/10 hover:text-white"
              title="Open on GitHub"
              aria-label={`Open ${repo.full_name} on GitHub`}
            >
              <ArrowUpRight size={11} />
            </a>
          </div>
        </>
      )}
    </article>
  );
});

export function RepoCardSkeleton() {
  return (
    <div className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <div className="skeleton h-8 w-8 rounded-lg" />
        <div className="flex-1 space-y-1.5">
          <div className="skeleton h-2.5 w-16" />
          <div className="skeleton h-3.5 w-32" />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="skeleton h-2.5 w-full" />
        <div className="skeleton h-2.5 w-4/5" />
      </div>
      <div className="flex gap-1.5">
        <div className="skeleton h-4 w-14 rounded-md" />
        <div className="skeleton h-4 w-16 rounded-md" />
      </div>
      <div className="skeleton h-1 w-full" />
      <div className="flex justify-between">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-3 w-16" />
      </div>
    </div>
  );
}

export function EmptyState({ query, onReset }) {
  return (
    <div className="card col-span-full flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-400/15 to-violet-500/15 text-teal-300 ring-1 ring-white/10">
        <Star size={24} strokeWidth={1.5} />
      </div>
      <div>
        <h3 className="text-[15px] font-semibold text-slate-200">No repositories match these filters</h3>
        <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-slate-500">
          {query ? (
            <>
              Nothing matched <span className="font-mono text-slate-300">“{query}”</span> with the current refinements.
            </>
          ) : (
            "Try relaxing the star minimum, language, or activity filters."
          )}
        </p>
      </div>
      <button onClick={onReset} className="btn-ghost mt-1 !text-[12.5px]">
        Reset filters
      </button>
    </div>
  );
}

export default RepoCard;
