import React, { useEffect, useState } from "react";
import { KeyRound, ShieldCheck, Info, ExternalLink, Trash2, Gauge, Github, Server, Zap } from "lucide-react";
import Modal, { CloseButton } from "./Modal";
import { getStoredToken, setStoredToken, fetchRateLimit, SNAPSHOT_META } from "../lib/github";
import { useToast } from "./Toast";
import { timeAgo } from "../lib/format";

export default function SettingsModal({ open, onClose, onOpenLibrary }) {
  const [token, setToken] = useState("");
  const [rate, setRate] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setToken(getStoredToken());
      fetchRateLimit().then(setRate);
    }
  }, [open]);

  const save = () => {
    setStoredToken(token);
    toast.success(token ? "Personal access token saved — higher rate limits enabled." : "Token removed. Using anonymous access.");
    onClose();
  };

  const usingProxy = rate?.mode === "proxy";

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-lg" labelledBy="settings-title">
      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.05] text-slate-300 ring-1 ring-white/10">
            <Gauge size={16} />
          </div>
          <div className="flex-1">
            <h2 id="settings-title" className="text-[15px] font-semibold text-white">Settings & API access</h2>
            <p className="text-[11.5px] text-slate-500">Connection mode, rate limits and local data</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="space-y-4 px-5 py-4">
          {/* connection mode */}
          <div
            className={`rounded-xl border p-3 ${
              usingProxy ? "border-teal-400/25 bg-teal-400/[0.05]" : "border-slate-400/20 bg-white/[0.02]"
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
              {usingProxy ? (
                <>
                  <Server size={11} className="text-teal-300" /> <span className="text-teal-300">Server proxy active</span>
                </>
              ) : (
                <>
                  <Zap size={11} className="text-amber-300" /> <span className="text-amber-300">Direct browser mode</span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-400">
              {usingProxy ? (
                <>
                  Requests are cached by the RepoReach server, so many visitors share one upstream call.
                  {rate?.authenticated ? " A server-side token is configured." : " No server token — the cache still shields most traffic."}
                </>
              ) : (
                <>
                  This deployment has no backend, so your browser calls GitHub directly. Add a token below to avoid rate
                  limits, or deploy the included server for caching.
                </>
              )}
            </p>
            {usingProxy && rate?.stats ? (
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-2 font-mono text-[10.5px]">
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-600">cache hits</div>
                  <div className="text-slate-200">{rate.stats.hits}</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-600">entries</div>
                  <div className="text-slate-200">{rate.cache_entries}</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-600">uptime</div>
                  <div className="text-slate-200">{Math.round((rate.uptime_seconds || 0) / 60)}m</div>
                </div>
              </div>
            ) : null}
          </div>

          {/* token */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5">
              <KeyRound size={13} className="text-teal-300" />
              <label htmlFor="gh-token" className="text-[12px] font-semibold text-slate-200">
                Personal access token
              </label>
              <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-slate-500">
                {usingProxy ? "optional" : "recommended"}
              </span>
            </div>
            <input
              id="gh-token"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="github_pat_… or ghp_…"
              autoComplete="off"
              className="input !font-mono !text-[12px]"
            />
            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
              <ShieldCheck size={12} className="mt-0.5 shrink-0 text-teal-400/70" />
              {usingProxy ? (
                <>
                  Sent only in this browser&rsquo;s requests to the RepoReach proxy, never stored on the server. The
                  operator configures a shared token via <code className="rounded bg-white/[0.06] px-1">GITHUB_TOKEN</code>.
                </>
              ) : (
                <>Stored in this browser&rsquo;s localStorage and sent directly to api.github.com.</>
              )}{" "}
              <a
                href="https://github.com/settings/tokens?type=beta"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-0.5 whitespace-nowrap text-teal-300 hover:underline"
              >
                Create one <ExternalLink size={10} />
              </a>
            </p>
          </div>

          {/* rate limits */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">API rate limit</span>
              {rate ? (
                <span className="flex items-center gap-1 text-[10px] text-teal-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-400" /> {usingProxy ? "proxy" : "direct"}
                </span>
              ) : (
                <span className="text-[10px] text-amber-300">offline snapshot</span>
              )}
            </div>
            {rate && !usingProxy ? (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Search API", data: rate.search },
                  { label: "Core API", data: rate.core },
                ].map(({ label, data }) => (
                  <div key={label}>
                    <div className="flex items-baseline justify-between text-[11px]">
                      <span className="text-slate-400">{label}</span>
                      <span className="font-mono text-[11px] text-slate-200">
                        {data ? `${data.remaining}/${data.limit}` : "—"}
                      </span>
                    </div>
                    {data ? (
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400"
                          style={{ width: `${Math.max(2, (data.remaining / data.limit) * 100)}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : usingProxy ? (
              <p className="text-[11.5px] leading-relaxed text-slate-500">
                Rate limits are managed server-side with caching, so visitors don&rsquo;t compete for quota. Data refreshes
                every 5–30 minutes depending on the endpoint.
              </p>
            ) : (
              <p className="text-[11.5px] text-slate-500">
                GitHub is unreachable right now — the explorer is serving its bundled snapshot.
              </p>
            )}
          </div>

          {/* about */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              <Info size={11} /> About the data
            </div>
            <ul className="space-y-1 text-[11.5px] leading-relaxed text-slate-500">
              <li>• Repository search & commit analytics come from the public GitHub REST API v3.</li>
              <li>• Offline fallback: {SNAPSHOT_META.count} real repositories captured {timeAgo(SNAPSHOT_META.capturedAt)}.</li>
              <li>• Bookmarks, notes, tags and filters persist in this browser only — never uploaded.</li>
            </ul>
            <button
              onClick={() => {
                if (window.confirm("Delete all bookmarks, notes and tags stored in this browser?")) {
                  onOpenLibrary?.("clear");
                }
              }}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-2.5 py-1.5 text-[11px] font-medium text-rose-300 transition-colors hover:bg-rose-400/[0.12]"
            >
              <Trash2 size={11} /> Clear local library data
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] px-5 py-3.5">
          <button onClick={onClose} className="btn-ghost !h-8 !rounded-lg !text-[12px]">Cancel</button>
          <button onClick={save} className="btn-primary !h-8 !rounded-lg !px-3.5 !text-[12px]">Save settings</button>
        </div>
      </div>
    </Modal>
  );
}
