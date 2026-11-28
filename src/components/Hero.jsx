import React from "react";
import { Star, GitFork, TriangleAlert, Flame, TrendingUp, Sparkles, Clock3 } from "lucide-react";
import { formatCount, median, timeAgo } from "../lib/format";
import { SourceBadge } from "./SourceBadge";

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="card group relative overflow-hidden p-4 transition-colors duration-200 hover:border-white/[0.12]">
      <div className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-[0.12] blur-2xl ${accent}`} />
      <div className="flex items-center justify-between">
        <span className="label">{label}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-lg bg-white/[0.05] text-slate-300`}>
          <Icon size={14} strokeWidth={2} />
        </span>
      </div>
      <div className="mt-2 font-mono text-[26px] font-semibold leading-none tracking-tight text-white">{value}</div>
      {sub ? <div className="mt-1.5 text-[11px] text-slate-500">{sub}</div> : null}
    </div>
  );
}

export default function Hero({ repos, source, snapshotMeta, lastSync }) {
  const stars = repos.reduce((t, r) => t + (r.stargazers_count || 0), 0);
  const forks = repos.reduce((t, r) => t + (r.forks_count || 0), 0);
  const issues = repos.reduce((t, r) => t + (r.open_issues_count || 0), 0);
  const langs = new Set(repos.map((r) => r.language).filter(Boolean)).size;
  const medStars = median(repos.map((r) => r.stargazers_count || 0));
  const latest = repos.reduce((m, r) => (!m || new Date(r.pushed_at) > new Date(m) ? r.pushed_at : m), null);

  return (
    <section className="relative" id="top">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-400/[0.09] px-2.5 py-1 text-[11px] font-semibold text-violet-300">
              <Sparkles size={11} /> Open-source intelligence
            </span>
            <span className="hidden sm:inline-flex">
              <SourceBadge source={source} snapshotMeta={snapshotMeta} lastSync={lastSync} />
            </span>
          </div>
          <h1 className="text-[30px] font-bold leading-[1.12] tracking-tight text-white sm:text-[38px]">
            Discover the projects{" "}
            <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-sky-400 bg-clip-text text-transparent">
              shaping open source
            </span>
          </h1>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-400 sm:text-sm">
            Explore trending repositories from the GitHub REST API — browse by category, sort and filter, chart
            their momentum, then bookmark and annotate the ones worth building on.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 lg:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
            <Flame size={12} className="text-orange-400" /> {repos.length} ranked repos
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
            <TrendingUp size={12} className="text-teal-400" /> median {formatCount(medStars)} ★
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
            <Clock3 size={11} className="text-sky-400" /> updated {latest ? timeAgo(latest) : "—"}
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={Star} label="Total stars" value={formatCount(stars)} sub="across current results" accent="bg-amber-400" />
        <StatCard icon={GitFork} label="Forks" value={formatCount(forks)} sub="forked copies" accent="bg-sky-400" />
        <StatCard
          icon={TriangleAlert}
          label="Open issues"
          value={formatCount(issues)}
          sub="issues + PRs"
          accent="bg-orange-400"
        />
        <StatCard icon={TrendingUp} label="Languages" value={langs} sub={`${repos.length} repos analysed`} accent="bg-teal-400" />
      </div>
    </section>
  );
}
