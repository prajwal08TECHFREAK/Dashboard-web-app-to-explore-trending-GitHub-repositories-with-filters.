import React from "react";

/**
 * Last line of defence: if anything throws during render we show a readable
 * recovery screen instead of a blank white page. Also handles the case where
 * a stale cached bundle fails to boot at all.
 */
export default class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("RepoReach crashed:", error, info?.componentStack);
  }

  hardReload = () => {
    // clear caches so a stale service worker / bundle can't loop the error
    try {
      if ("caches" in window) {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      }
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center bg-ink-950 px-6 text-center">
        <div className="max-w-md">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-400/20 to-violet-500/20 ring-1 ring-white/10">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 9v4m0 4h.01" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" />
              <path d="M10.3 3.9 2.4 17.5A1.7 1.7 0 0 0 3.9 20h16.2a1.7 1.7 0 0 0 1.5-2.5L13.7 3.9a1.7 1.7 0 0 0-3.4 0Z" stroke="#a78bfa" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="mt-4 text-[20px] font-bold tracking-tight text-white">Something went wrong</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
            RepoReach hit an unexpected error while rendering. Reloading usually fixes it — your bookmarks and notes are
            safe in this browser.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={this.hardReload}
              className="rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-4 py-2 text-[13px] font-semibold text-ink-950 transition-transform hover:scale-[1.02]"
            >
              Reload the app
            </button>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer noopener"
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-slate-300 hover:bg-white/[0.08]"
            >
              Open GitHub
            </a>
          </div>
          <details className="mt-5 text-left">
            <summary className="cursor-pointer text-[11px] font-medium text-slate-500 hover:text-slate-300">
              Technical details
            </summary>
            <pre className="mt-2 max-h-40 overflow-auto rounded-lg border border-white/10 bg-black/40 p-2.5 font-mono text-[10.5px] leading-relaxed text-rose-300/80">
              {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
