import React, { useRef, useState } from "react";
import {
  ArrowUpDown,
  ChevronDown,
  SlidersHorizontal,
  X,
  Check,
  RotateCcw,
  LayoutGrid,
  Rows3,
} from "lucide-react";
import { LANGUAGE_COLORS, COMMON_LANGUAGES, languageColor } from "../lib/languages";
import { TOPIC_FILTERS } from "../lib/topics";
import { useDismiss } from "../hooks/useUtils";

const SORTS = [
  { id: "stars", label: "Most stars", icon: "★" },
  { id: "forks", label: "Most forks", icon: "⑂" },
  { id: "updated", label: "Recently updated", icon: "↻" },
  { id: "created", label: "Newest", icon: "✦" },
  { id: "name", label: "Name (A–Z)", icon: "A" },
];

const PUSHED_OPTIONS = [
  { id: 0, label: "Any time" },
  { id: 7, label: "Past week" },
  { id: 30, label: "Past month" },
  { id: 90, label: "Past 3 months" },
  { id: 365, label: "Past year" },
];

const STARS_MIN = 0;
const STARS_MAX = 100000;
const toSlider = (v) => Math.round((Math.log10(Math.max(v, 1)) / Math.log10(STARS_MAX)) * 100);
const fromSlider = (pct) => (pct <= 0 ? 0 : Math.round(Math.pow(10, (pct / 100) * Math.log10(STARS_MAX))));

function Popover({ open, children, className = "" }) {
  if (!open) return null;
  return (
    <div
      className={`panel-in absolute right-0 top-[calc(100%+8px)] z-30 w-[268px] rounded-xl border border-white/10 bg-ink-800/98 p-3 shadow-2xl backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

function SortDropdown({ sort, onSort }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(ref, () => setOpen(false), open);
  const active = SORTS.find((s) => s.id === sort) || SORTS[0];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn-ghost !h-9 !rounded-lg !px-3 text-[12.5px]"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <ArrowUpDown size={13} className="text-teal-300" />
        <span className="text-slate-400">Sort:</span>
        <span className="font-semibold text-white">{active.label}</span>
        <ChevronDown size={13} className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <Popover open={open}>
        <div className="label mb-1.5 px-1">Sort repositories</div>
        <ul role="listbox">
          {SORTS.map((s) => (
            <li key={s.id}>
              <button
                role="option"
                aria-selected={sort === s.id}
                onClick={() => {
                  onSort(s.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${
                  sort === s.id ? "bg-teal-400/[0.1] text-teal-200" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-3 text-center text-[11px] text-slate-500">{s.icon}</span>
                  {s.label}
                </span>
                {sort === s.id ? <Check size={13} className="text-teal-300" /> : null}
              </button>
            </li>
          ))}
        </ul>
      </Popover>
    </div>
  );
}

function LanguageDropdown({ value, onChange, counts }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(ref, () => setOpen(false), open);
  const [filter, setFilter] = useState("");

  const langs = COMMON_LANGUAGES.filter((l) => l.toLowerCase().includes(filter.toLowerCase()));
  const present = Object.keys(counts || {});

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`btn-ghost !h-9 !rounded-lg !px-3 text-[12.5px] ${value ? "!border-teal-400/30 !bg-teal-400/[0.07] text-teal-200" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {value ? (
          <span className="h-2 w-2 rounded-full" style={{ background: languageColor(value) }} />
        ) : (
          <span className="i-dot grid h-2 w-2 place-items-center rounded-full border border-slate-500" />
        )}
        <span className={value ? "font-semibold" : "text-slate-400"}>{value || "Language"}</span>
        {value ? (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => e.key === "Enter" && onChange("")}
            className="ml-0.5 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Clear language"
          >
            <X size={11} />
          </span>
        ) : (
          <ChevronDown size={13} className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>
      <Popover open={open} className="!w-[248px]">
        <input
          autoFocus
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter languages…"
          className="input mb-2 !py-1.5 !text-[12.5px]"
        />
        <div className="max-h-64 overflow-y-auto pr-0.5">
          <button
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12.5px] ${
              !value ? "bg-teal-400/[0.1] text-teal-200" : "text-slate-300 hover:bg-white/[0.06]"
            }`}
          >
            All languages
            {!value ? <Check size={12} /> : null}
          </button>
          {present.length ? (
            <>
              <div className="label mb-1 mt-2 px-1">In results</div>
              {present.map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    onChange(l);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12.5px] ${
                    value === l ? "bg-teal-400/[0.1] text-teal-200" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: languageColor(l) }} />
                    {l}
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-500">{counts[l]}</span>
                </button>
              ))}
            </>
          ) : null}
          <div className="label mb-1 mt-2 px-1">All languages</div>
          {langs
            .filter((l) => !present.includes(l))
            .slice(0, 18)
            .map((l) => (
              <button
                key={l}
                onClick={() => {
                  onChange(l);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] ${
                  value === l ? "bg-teal-400/[0.1] text-teal-200" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: LANGUAGE_COLORS[l] || "#8b949e" }} />
                {l}
              </button>
            ))}
        </div>
      </Popover>
    </div>
  );
}

function AdvancedDropdown({ filters, onChange, onReset }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(ref, () => setOpen(false), open);
  const activeCount =
    (filters.minStars > 0 ? 1 : 0) + (filters.pushedWithin ? 1 : 0) + (filters.license ? 1 : 0) + (filters.hasIssues ? 1 : 0);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`btn-ghost !h-9 !rounded-lg !px-3 text-[12.5px] ${activeCount ? "!border-teal-400/30 !bg-teal-400/[0.07] text-teal-200" : ""}`}
        aria-expanded={open}
      >
        <SlidersHorizontal size={13} className={activeCount ? "text-teal-300" : "text-slate-400"} />
        <span className={activeCount ? "font-semibold" : "text-slate-400"}>Filters</span>
        {activeCount ? (
          <span className="grid h-4 min-w-4 place-items-center rounded-full bg-teal-400 px-1 text-[10px] font-bold text-ink-950">
            {activeCount}
          </span>
        ) : null}
      </button>
      <Popover open={open} className="!w-[292px]">
        <div className="mb-3 flex items-center justify-between">
          <span className="label">Refine results</span>
          <button onClick={onReset} className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-teal-300">
            <RotateCcw size={10} /> Reset
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-[12px] font-medium text-slate-300">Minimum stars</span>
              <span className="font-mono text-[11.5px] text-teal-300">
                {filters.minStars === 0 ? "any" : `≥ ${filters.minStars.toLocaleString()}`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={toSlider(filters.minStars)}
              onChange={(e) => onChange({ minStars: fromSlider(Number(e.target.value)) })}
              className="slider w-full"
              style={{ "--fill": `${toSlider(filters.minStars)}%` }}
              aria-label="Minimum stars"
            />
            <div className="mt-1 flex justify-between font-mono text-[9.5px] text-slate-600">
              <span>0</span>
              <span>1k</span>
              <span>10k</span>
              <span>100k</span>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[12px] font-medium text-slate-300">Last pushed</span>
            <div className="grid grid-cols-2 gap-1.5">
              {PUSHED_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => onChange({ pushedWithin: o.id })}
                  className={`rounded-lg border px-2 py-1.5 text-[11.5px] transition-colors ${
                    filters.pushedWithin === o.id
                      ? "border-teal-400/40 bg-teal-400/[0.12] text-teal-200"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[12px] font-medium text-slate-300">License</span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: "", label: "Any" },
                { id: "MIT", label: "MIT" },
                { id: "Apache-2.0", label: "Apache 2.0" },
                { id: "GPL-3.0", label: "GPL 3.0" },
              ].map((o) => (
                <button
                  key={o.id || "any"}
                  onClick={() => onChange({ license: o.id })}
                  className={`rounded-lg border px-2 py-1.5 text-[11.5px] transition-colors ${
                    filters.license === o.id
                      ? "border-teal-400/40 bg-teal-400/[0.12] text-teal-200"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2">
            <span className="text-[12px] font-medium text-slate-300">Has open issues</span>
            <span
              className={`relative h-5 w-9 rounded-full transition-colors ${filters.hasIssues ? "bg-teal-400" : "bg-white/15"}`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${filters.hasIssues ? "translate-x-[18px]" : "translate-x-0.5"}`}
              />
            </span>
            <input
              type="checkbox"
              className="sr-only"
              checked={filters.hasIssues}
              onChange={(e) => onChange({ hasIssues: e.target.checked })}
            />
          </label>
        </div>
      </Popover>
    </div>
  );
}

export default function FilterControls({
  sort,
  onSort,
  language,
  onLanguage,
  languageCounts,
  topic,
  onTopic,
  filters,
  onFiltersChange,
  onResetFilters,
  view,
  onView,
  resultCount,
  activeFilterCount,
}) {
  return (
    <div className="card sticky top-16 z-20 space-y-3 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <SortDropdown sort={sort} onSort={onSort} />
        <LanguageDropdown value={language} onChange={onLanguage} counts={languageCounts} />
        <AdvancedDropdown filters={filters} onChange={onFiltersChange} onReset={onResetFilters} />

        {(language || filters.minStars > 0 || filters.pushedWithin || filters.license || filters.hasIssues || topic) && (
          <button
            onClick={() => {
              onLanguage("");
              onResetFilters();
              onTopic(null);
            }}
            className="btn-subtle !h-9 !rounded-lg !px-2.5 text-[12px] !text-slate-400 hover:!text-rose-300"
          >
            <X size={12} /> Clear all
          </button>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          <span className="hidden font-mono text-[11.5px] text-slate-500 sm:inline">
            <span className="text-slate-200">{resultCount}</span> shown
            {activeFilterCount ? <span className="text-teal-400/80"> · {activeFilterCount} filters</span> : null}
          </span>
          <div className="flex rounded-lg border border-white/10 bg-ink-900/70 p-0.5" role="group" aria-label="View mode">
            <button
              onClick={() => onView("grid")}
              className={`grid h-7 w-7 place-items-center rounded-md transition-colors ${view === "grid" ? "bg-white/10 text-teal-300" : "text-slate-500 hover:text-slate-300"}`}
              aria-pressed={view === "grid"}
              title="Grid view"
            >
              <LayoutGrid size={13} />
            </button>
            <button
              onClick={() => onView("list")}
              className={`grid h-7 w-7 place-items-center rounded-md transition-colors ${view === "list" ? "bg-white/10 text-teal-300" : "text-slate-500 hover:text-slate-300"}`}
              aria-pressed={view === "list"}
              title="List view"
            >
              <Rows3 size={13} />
            </button>
          </div>
        </div>
      </div>

      <div className="hairline" />

      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        <span className="shrink-0 pr-0.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-600">
          Topics
        </span>
        {TOPIC_FILTERS.map((t) => {
          const active = topic === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onTopic(active ? null : t.id)}
              className={`chip shrink-0 ${active ? "chip-active" : ""}`}
              aria-pressed={active}
            >
              {t.label}
              {active ? <X size={10} /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
