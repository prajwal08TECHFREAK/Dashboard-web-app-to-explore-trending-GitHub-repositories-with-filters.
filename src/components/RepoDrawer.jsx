import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Bookmark,
  BookmarkCheck,
  Star,
  GitFork,
  CircleDot,
  Eye,
  Scale,
  ExternalLink,
  Globe,
  Calendar,
  Clock3,
  StickyNote,
  Tag,
  Plus,
  Check,
  Loader2,
  Sparkles,
} from "lucide-react";
import { formatCount, formatFull, timeAgo, formatDate } from "../lib/format";
import { languageColor } from "../lib/languages";
import { fetchRepoAnalytics } from "../lib/github";
import { CommitTrendLine, MonthlyMomentum } from "./Charts";
import Avatar from "./Avatar";

function StatBox({ icon: Icon, label, value, full, accent = "text-slate-300" }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5" title={full}>
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-slate-500">
        <Icon size={11} /> {label}
      </div>
      <div className={`mt-1 font-mono text-[17px] font-semibold leading-none ${accent}`}>{value}</div>
    </div>
  );
}

function momentumScore(activity) {
  if (!activity?.length) return null;
  const recent = activity.slice(-8).reduce((t, w) => t + w.total, 0);
  const prior = activity.slice(-16, -8).reduce((t, w) => t + w.total, 0);
  if (prior === 0) return recent > 0 ? 100 : 0;
  return Math.round(((recent - prior) / prior) * 100);
}

export default function RepoDrawer({ repo, onClose, saved, entry, onToggleSave, onSetNote, onAddTag, onRemoveTag }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [noteDraft, setNoteDraft] = useState(entry?.note || "");
  const [tagDraft, setTagDraft] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);

  const isSaved = Boolean(saved);

  useEffect(() => {
    setNoteDraft(entry?.note || "");
    setTagDraft("");
    setNoteSaved(false);
  }, [repo?.full_name]);

  useEffect(() => {
    if (!repo) return;
    let cancelled = false;
    setAnalytics(null);
    setLoading(true);
    fetchRepoAnalytics(repo.full_name)
      .then((a) => {
        if (!cancelled) setAnalytics(a);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [repo?.full_name]);

  const momentum = useMemo(() => momentumScore(analytics?.commit_activity), [analytics]);
  const totalCommits = useMemo(
    () => (analytics?.commit_activity || []).reduce((t, w) => t + w.total, 0),
    [analytics]
  );

  // autosave note (debounced) when repo is in library
  useEffect(() => {
    if (!isSaved) return;
    if (noteDraft === (entry?.note || "")) return;
    const t = setTimeout(() => {
      onSetNote(repo.full_name, noteDraft);
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 1400);
    }, 700);
    return () => clearTimeout(t);
  }, [noteDraft, isSaved, repo?.full_name]);

  if (!repo) return null;

  const color = languageColor(repo.language);

  const commitTag = () => {
    if (!tagDraft.trim() || !isSaved) return;
    onAddTag(repo.full_name, tagDraft);
    setTagDraft("");
  };

  return (
    <div className="overlay-in fixed inset-0 z-50 flex justify-end bg-ink-950/60 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside
        className="panel-in flex h-full w-full max-w-[520px] flex-col border-l border-white/[0.08] bg-ink-900 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={`${repo.full_name} details`}
      >
        {/* header */}
        <div className="relative shrink-0 border-b border-white/[0.07] px-5 pb-4 pt-5">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30"
            style={{ background: `radial-gradient(60% 100% at 30% 0%, ${color}40, transparent)` }}
          />
          <div className="relative flex items-start gap-3">
            <Avatar src={repo.owner?.avatar_url} name={repo.owner?.login} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-[11.5px] text-slate-500">{repo.owner?.login}</div>
              <h2 className="truncate text-[19px] font-bold leading-tight text-white">{repo.name}</h2>
            </div>
            <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close details">
              <X size={17} />
            </button>
          </div>
          <p className="relative mt-3 text-[12.5px] leading-relaxed text-slate-400">
            {repo.description || <span className="italic text-slate-600">No description provided.</span>}
          </p>
          {repo.topics?.length ? (
            <div className="relative mt-2.5 flex flex-wrap gap-1">
              {repo.topics.slice(0, 8).map((t) => (
                <span key={t} className="topic-chip">{t}</span>
              ))}
            </div>
          ) : null}
          <div className="relative mt-3.5 flex items-center gap-2">
            <button
              onClick={() => onToggleSave(repo)}
              className={`btn !h-8 !rounded-lg !px-3 !text-[12px] ${
                isSaved
                  ? "border border-violet-400/40 bg-violet-400/[0.14] text-violet-200 hover:bg-violet-400/20"
                  : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              {isSaved ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
              {isSaved ? "In library" : "Save to library"}
            </button>
            <a href={repo.html_url} target="_blank" rel="noreferrer noopener" className="btn-ghost !h-8 !rounded-lg !px-3 !text-[12px]">
              <ExternalLink size={12} /> GitHub
            </a>
            {repo.homepage ? (
              <a href={repo.homepage} target="_blank" rel="noreferrer noopener" className="btn-subtle !h-8 !rounded-lg !px-2.5 !text-[12px]">
                <Globe size={12} /> Site
              </a>
            ) : null}
          </div>
        </div>

        {/* scroll body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {/* stats grid */}
          <div className="grid grid-cols-3 gap-2">
            <StatBox icon={Star} label="Stars" value={formatCount(repo.stargazers_count)} full={`${formatFull(repo.stargazers_count)} stars`} accent="text-amber-300" />
            <StatBox icon={GitFork} label="Forks" value={formatCount(repo.forks_count)} full={`${formatFull(repo.forks_count)} forks`} accent="text-sky-300" />
            <StatBox icon={CircleDot} label="Issues" value={formatCount(repo.open_issues_count)} full={`${formatFull(repo.open_issues_count)} open issues & PRs`} accent="text-orange-300" />
            <StatBox icon={Eye} label="Watchers" value={repo.subscribers_count ? formatCount(repo.subscribers_count) : "—"} full="Watchers" accent="text-teal-300" />
            <StatBox icon={Scale} label="License" value={repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? repo.license.spdx_id : "None"} full={repo.license?.name || "No license detected"} />
            <StatBox icon={Calendar} label="Age" value={timeAgo(repo.created_at).replace(" ago", "")} full={`Created ${formatDate(repo.created_at)}`} />
          </div>

          {/* language + dates */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: color }} />
              <span className="text-slate-300">{repo.language || "Unknown"}</span>
            </span>
            <span className="inline-flex items-center gap-1"><Clock3 size={10.5} /> pushed {timeAgo(repo.pushed_at)}</span>
            <span className="inline-flex items-center gap-1"><Calendar size={10.5} /> created {formatDate(repo.created_at)}</span>
          </div>

          {/* analytics */}
          <div className="mt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <Sparkles size={12} className="text-teal-300" /> Contribution analytics
              </h3>
              {analytics?.source === "snapshot" ? (
                <span className="rounded-md border border-amber-400/20 bg-amber-400/[0.08] px-1.5 py-0.5 text-[9.5px] font-medium text-amber-300">
                  cached
                </span>
              ) : null}
            </div>

            {loading ? (
              <div className="grid h-[180px] place-items-center rounded-xl border border-white/[0.07] bg-white/[0.02]">
                <div className="flex items-center gap-2 text-[12px] text-slate-500">
                  <Loader2 size={14} className="animate-spin text-teal-400" /> Loading commit history…
                </div>
              </div>
            ) : analytics?.commit_activity?.length ? (
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                <CommitTrendLine activity={analytics.commit_activity} />
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">
                  <div>
                    <div className="text-[9.5px] uppercase tracking-[0.1em] text-slate-600">52w commits</div>
                    <div className="font-mono text-[13px] text-slate-200">{formatCount(totalCommits)}</div>
                  </div>
                  <div>
                    <div className="text-[9.5px] uppercase tracking-[0.1em] text-slate-600">8w momentum</div>
                    <div className={`font-mono text-[13px] ${momentum > 0 ? "text-teal-300" : momentum < 0 ? "text-rose-300" : "text-slate-300"}`}>
                      {momentum === null ? "—" : `${momentum > 0 ? "+" : ""}${momentum}%`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9.5px] uppercase tracking-[0.1em] text-slate-600">avg / week</div>
                    <div className="font-mono text-[13px] text-slate-200">
                      {analytics.commit_activity.length ? Math.round(totalCommits / analytics.commit_activity.length) : 0}
                    </div>
                  </div>
                </div>
                <div className="mt-3 border-t border-white/[0.06] pt-3">
                  <div className="mb-1 text-[10px] uppercase tracking-[0.1em] text-slate-600">Monthly momentum</div>
                  <MonthlyMomentum activity={analytics.commit_activity} />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-[12px] text-slate-500">
                Commit statistics aren’t available for this repository yet.
              </div>
            )}
          </div>

          {/* notes & tags */}
          <div className="mt-5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <StickyNote size={12} className="text-amber-300" /> Your notes
              </h3>
              {!isSaved ? (
                <span className="text-[10px] text-slate-500">save to enable</span>
              ) : noteSaved ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-teal-300"><Check size={10} /> saved</span>
              ) : null}
            </div>

            {isSaved ? (
              <>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Why does this repo matter? Architecture notes, ideas, follow-ups…"
                  rows={4}
                  className="input mt-2.5 resize-y !text-[12.5px] leading-relaxed"
                />
                <div className="mt-2.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] text-slate-600">
                    <Tag size={10} /> tags
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(entry?.tags || []).map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 rounded-md border border-violet-400/25 bg-violet-400/[0.1] px-2 py-0.5 text-[11px] text-violet-200">
                        {t}
                        <button onClick={() => onRemoveTag(repo.full_name, t)} className="text-violet-300/60 hover:text-violet-100" aria-label={`Remove tag ${t}`}>
                          <X size={9} />
                        </button>
                      </span>
                    ))}
                    <div className="inline-flex items-center gap-1 rounded-md border border-dashed border-white/15 px-1.5 py-0.5">
                      <input
                        value={tagDraft}
                        onChange={(e) => setTagDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitTag();
                          }
                        }}
                        placeholder="add tag…"
                        className="w-20 bg-transparent text-[11px] text-slate-200 placeholder:text-slate-600 focus:outline-none"
                        aria-label="Add a tag"
                      />
                      <button onClick={commitTag} className="text-slate-500 hover:text-teal-300" aria-label="Add tag">
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-2 text-[12px] leading-relaxed text-slate-500">
                Bookmark this repository to attach private notes and tags. Everything stays in your browser’s local storage.
              </p>
            )}
          </div>

          <div className="pb-2" />
        </div>
      </aside>
    </div>
  );
}
