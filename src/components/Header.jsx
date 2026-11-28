import React, { forwardRef } from "react";
import { Search, X, BookmarkCheck, Settings, Github } from "lucide-react";
import Brand from "./Brand";

const Header = forwardRef(function Header(
  { query, onQueryChange, onOpenLibrary, savedCount, onOpenSettings },
  searchRef
) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:gap-5 lg:px-8">
        {/* Brand */}
        <a href="#top" className="group flex shrink-0 items-center gap-2.5" aria-label="RepoReach home">
          <Brand size={34} className="transition-transform duration-300 group-hover:scale-105" />
          <div className="hidden leading-none sm:block">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[17px] font-bold tracking-tight text-white">RepoReach</span>
              <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Explorer
              </span>
            </div>
            <div className="mt-1 text-[10.5px] font-medium tracking-wide text-slate-500">open-source project intelligence</div>
          </div>
        </a>

        {/* Search */}
        <div className="relative min-w-0 flex-1 sm:mx-2 sm:max-w-2xl">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            type="text"
            placeholder="Search repos, topics…"
            aria-label="Search repositories"
            spellCheck={false}
            className="input h-10 pl-10 pr-20 text-[13.5px]"
          />
          <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
            {query ? (
              <button
                onClick={() => onQueryChange("")}
                className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            ) : (
              <span className="hidden items-center gap-1 sm:flex">
                <kbd className="kbd">/</kbd>
                <span className="text-[10px] text-slate-600">to search</span>
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onOpenLibrary}
            className="btn-ghost relative !px-2.5 sm:!px-3"
            title="Your library (B)"
            aria-label={`Open library, ${savedCount} saved`}
          >
            <BookmarkCheck size={16} className="text-violet-300" />
            <span className="hidden text-[13px] sm:inline">Library</span>
            {savedCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400 px-1 text-[10px] font-bold text-ink-950">
                {savedCount > 99 ? "99+" : savedCount}
              </span>
            ) : null}
          </button>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer noopener"
            className="btn-subtle hidden !px-2.5 sm:inline-flex"
            title="Open GitHub"
            aria-label="Open GitHub"
          >
            <Github size={16} />
          </a>
          <button onClick={onOpenSettings} className="btn-subtle !px-2.5" title="Settings" aria-label="Settings">
            <Settings size={16} />
          </button>
        </div>
      </div>

    </header>
  );
});

export default Header;
