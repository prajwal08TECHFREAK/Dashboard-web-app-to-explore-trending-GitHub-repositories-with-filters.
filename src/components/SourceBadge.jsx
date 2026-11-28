import React from "react";
import { RadioTower, Database, Clock3 } from "lucide-react";
import { timeAgo } from "../lib/format";

/** Shows whether data is live from GitHub or from the bundled offline snapshot. */
export function SourceBadge({ source, snapshotMeta, lastSync, compact = false }) {
  const live = source === "live";
  const Icon = live ? RadioTower : Database;
  const label = live ? "Live GitHub API" : "Offline snapshot";
  const title = live
    ? "Fetching directly from api.github.com"
    : `GitHub API unreachable — showing a real snapshot captured ${timeAgo(snapshotMeta?.capturedAt)} (${snapshotMeta?.count ?? 0} repos)`;

  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        live
          ? "border-teal-400/25 bg-teal-400/[0.08] text-teal-300"
          : "border-amber-400/25 bg-amber-400/[0.08] text-amber-300"
      }`}
    >
      <Icon size={12} className={live ? "animate-pulse" : ""} />
      {label}
      {!live && !compact ? <span className="text-amber-200/60">· {timeAgo(snapshotMeta?.capturedAt)}</span> : null}
      {live && lastSync && !compact ? <span className="text-teal-200/60">· {timeAgo(lastSync)}</span> : null}
    </span>
  );
}

export function UpdatedHint({ lastSync }) {
  if (!lastSync) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
      <Clock3 size={11} /> synced {timeAgo(lastSync)}
    </span>
  );
}

export default SourceBadge;
