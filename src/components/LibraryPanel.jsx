import React, { useMemo, useState } from "react";
import { Bookmark, Search, Tag, Trash2, X, Download, ExternalLink, StickyNote, ArrowUpRight } from "lucide-react";
import Modal, { CloseButton } from "./Modal";
import Avatar from "./Avatar";
import { languageColor } from "../lib/languages";
import { timeAgo, formatCount } from "../lib/format";

export default function LibraryPanel({ open, onClose, saved, onRemove, onOpenRepo, onClearAll }) {
  const [filter, setFilter] = useState("");
  const [activeTag, setActiveTag] = useState(null);

  const entries = useMemo(() => Object.values(saved), [saved]);

  const allTags = useMemo(() => {
    const m = new Map();
    for (const e of entries) for (const t of e.tags || []) m.set(t, (m.get(t) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return entries
      .filter((e) => {
        if (activeTag && !(e.tags || []).includes(activeTag)) return false;
        if (!q) return true;
        const r = e.repo;
        return (
          r.full_name.toLowerCase().includes(q) ||
          (r.description || "").toLowerCase().includes(q) ||
          (e.note || "").toLowerCase().includes(q) ||
          (e.tags || []).some((t) => t.includes(q))
        );
      })
      .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
  }, [entries, filter, activeTag]);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), library: saved }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporeach-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-3xl" labelledBy="library-title">
      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-400/20 to-fuchsia-400/20 text-violet-300 ring-1 ring-white/10">
            <Bookmark size={16} />
          </div>
          <div className="flex-1">
            <h2 id="library-title" className="text-[15px] font-semibold text-white">Your library</h2>
            <p className="text-[11.5px] text-slate-500">
              {entries.length} saved {entries.length === 1 ? "repository" : "repositories"} · bookmarks, notes & tags stored locally
            </p>
          </div>
          <button onClick={exportJSON} disabled={!entries.length} className="btn-ghost !h-8 !rounded-lg !px-2.5 !text-[11.5px]">
            <Download size={12} /> Export
          </button>
          <CloseButton onClick={onClose} />
        </div>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/[0.04] text-slate-500 ring-1 ring-white/10">
              <Bookmark size={22} strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-slate-200">Nothing saved yet</h3>
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-slate-500">
                Tap the bookmark icon on any repository card to keep it here with private notes and tags.
              </p>
            </div>
            <button onClick={onClose} className="btn-primary mt-1 !h-8 !rounded-lg !text-[12px]">Browse repositories</button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-5 py-3">
              <div className="relative min-w-[180px] flex-1">
                <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter saved repos, notes, tags…"
                  className="input !py-2 !pl-9 !text-[12.5px]"
                />
              </div>
              {allTags.length ? (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  <Tag size={12} className="shrink-0 text-slate-600" />
                  {allTags.slice(0, 6).map(([t, n]) => (
                    <button
                      key={t}
                      onClick={() => setActiveTag(activeTag === t ? null : t)}
                      className={`chip shrink-0 !py-1 !text-[10.5px] ${activeTag === t ? "chip-active" : ""}`}
                    >
                      {t} <span className="text-slate-500">{n}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <button
                onClick={() => {
                  if (window.confirm("Remove all saved repositories, notes and tags?")) onClearAll();
                }}
                className="btn-subtle !h-8 !rounded-lg !px-2 !text-[11px] !text-slate-500 hover:!text-rose-300"
                title="Clear entire library"
              >
                <Trash2 size={12} />
              </button>
            </div>

            <ul className="max-h-[60vh] divide-y divide-white/[0.05] overflow-y-auto">
              {filtered.length === 0 ? (
                <li className="px-5 py-10 text-center text-[12.5px] text-slate-500">
                  No saved repositories match{activeTag ? ` tag “${activeTag}”` : " this filter"}.
                  {activeTag ? (
                    <button onClick={() => setActiveTag(null)} className="ml-2 inline-flex items-center gap-0.5 text-teal-300 hover:underline">
                      <X size={11} /> clear tag
                    </button>
                  ) : null}
                </li>
              ) : (
                filtered.map((entry) => {
                  const r = entry.repo;
                  return (
                    <li key={r.full_name} className="group flex gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.025]">
                      <Avatar src={r.owner?.avatar_url} name={r.owner?.login} size={34} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <button onClick={() => onOpenRepo(r)} className="truncate text-[13.5px] font-semibold text-slate-100 hover:text-teal-200">
                            {r.full_name}
                          </button>
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: languageColor(r.language) }} />
                            {r.language || "—"} · ★ {formatCount(r.stargazers_count)}
                          </span>
                        </div>
                        {r.description ? (
                          <p className="mt-0.5 line-clamp-1 text-[11.5px] text-slate-500">{r.description}</p>
                        ) : null}
                        {entry.note ? (
                          <p className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-400/15 bg-amber-400/[0.05] px-2 py-1 text-[11.5px] leading-snug text-amber-100/80">
                            <StickyNote size={11} className="mt-0.5 shrink-0 text-amber-300/70" />
                            <span className="line-clamp-2">{entry.note}</span>
                          </p>
                        ) : null}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {(entry.tags || []).map((t) => (
                            <span key={t} className="rounded border border-violet-400/20 bg-violet-400/[0.08] px-1.5 py-0.5 text-[10px] text-violet-200/90">
                              {t}
                            </span>
                          ))}
                          <span className="text-[10px] text-slate-600">saved {timeAgo(entry.savedAt)}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                        <div className="flex items-center gap-1">
                          <a
                            href={r.html_url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="grid h-6 w-6 place-items-center rounded-md text-slate-500 hover:bg-white/10 hover:text-white"
                            title="Open on GitHub"
                          >
                            <ExternalLink size={12} />
                          </a>
                          <button
                            onClick={() => onOpenRepo(r)}
                            className="grid h-6 w-6 place-items-center rounded-md text-slate-500 hover:bg-white/10 hover:text-teal-300"
                            title="Open notes"
                          >
                            <ArrowUpRight size={13} />
                          </button>
                          <button
                            onClick={() => onRemove(r.full_name)}
                            className="grid h-6 w-6 place-items-center rounded-md text-slate-500 hover:bg-rose-400/10 hover:text-rose-300"
                            title="Remove from library"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
}
