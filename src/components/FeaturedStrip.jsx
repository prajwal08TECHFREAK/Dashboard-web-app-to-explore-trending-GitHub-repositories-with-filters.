import React, { useEffect, useMemo, useRef, useState } from "react";
import { Line } from "react-chartjs-2";
import { Activity, ArrowUpRight, Loader2, Star, TrendingDown, TrendingUp, Minus } from "lucide-react";
import "../lib/chartSetup";
import analyticsData from "../data/analytics.json";
import snapshotData from "../data/snapshot.json";
import { baseScales, tooltipStyle } from "../lib/chartTheme";
import { formatCount, timeAgo } from "../lib/format";
import Avatar from "./Avatar";
import { useInView } from "../hooks/useUtils";

function sparkData(weeks) {
  return {
    labels: weeks.map((w) => new Date(w.week * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" })),
    datasets: [
      {
        data: weeks.map((w) => w.total),
        borderColor: "#2dd4bf",
        backgroundColor: (ctx) => {
          const { chart } = ctx;
          if (!chart.chartArea) return "rgba(45,212,191,0.12)";
          const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
          g.addColorStop(0, "rgba(45,212,191,0.3)");
          g.addColorStop(1, "rgba(45,212,191,0)");
          return g;
        },
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 1.75,
      },
    ],
  };
}

const sparkOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      ...tooltipStyle,
      callbacks: {
        title: (items) => `Week of ${items[0]?.label}`,
        label: (ctx) => ` ${ctx.parsed.y} commits`,
      },
    },
  },
  scales: {
    x: { display: false },
    y: { display: false, beginAtZero: true },
  },
};

function TrendBadge({ delta }) {
  if (delta === null) return null;
  const Icon = delta > 5 ? TrendingUp : delta < -5 ? TrendingDown : Minus;
  const cls =
    delta > 5
      ? "text-teal-300 bg-teal-400/10"
      : delta < -5
        ? "text-rose-300 bg-rose-400/10"
        : "text-slate-400 bg-white/[0.05]";
  const label = delta > 999 ? "999+" : delta < -999 ? "-999" : delta;
  return (
    <span
      title={`${delta > 0 ? "+" : ""}${delta}% commits vs prior 8 weeks`}
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${cls}`}
    >
      <Icon size={10} /> {delta > 0 ? "+" : ""}
      {label}%
    </span>
  );
}

/** Featured major OSS projects with real 52-week commit analytics. */
export default function FeaturedStrip({ source }) {
  const [ref, inView] = useInView();
  const byRepo = analyticsData?.by_repo || {};

  const featured = useMemo(() => {
    const repos = snapshotData?.repos || [];
    return Object.entries(byRepo)
      .map(([fullName, a]) => {
        const repo = repos.find((r) => r.full_name === fullName);
        if (!repo || !a?.commit_activity?.length) return null;
        const recent = a.commit_activity.slice(-8).reduce((t, w) => t + w.total, 0);
        const prior = a.commit_activity.slice(-16, -8).reduce((t, w) => t + w.total, 0);
        const delta = prior === 0 ? (recent > 0 ? 100 : 0) : Math.round(((recent - prior) / prior) * 100);
        const total = a.commit_activity.reduce((t, w) => t + w.total, 0);
        return { repo, analytics: a, total, delta };
      })
      .filter(Boolean)
      .sort((x, y) => y.repo.stargazers_count - x.repo.stargazers_count)
      .slice(0, 4);
  }, [byRepo]);

  if (!featured.length) return null;

  return (
    <section className="mt-9" ref={ref}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-teal-400/80">
            <Activity size={11} /> Commit radar
          </div>
          <h2 className="text-[19px] font-bold tracking-tight text-white sm:text-[21px]">Momentum of flagship projects</h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            52-week commit activity from the GitHub statistics API · snapshot captured {timeAgo(analyticsData?.captured_at)}
          </p>
        </div>
        <a
          href="#explore"
          className="hidden shrink-0 items-center gap-1 text-[11.5px] font-medium text-teal-300 hover:underline sm:inline-flex"
        >
          explore all repositories <ArrowUpRight size={12} />
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {featured.map(({ repo, analytics, total, delta }) => (
          <div key={repo.full_name} className="card group p-3.5 transition-colors hover:border-teal-400/25">
            <div className="flex items-start gap-2.5">
              <Avatar src={repo.owner?.avatar_url} name={repo.owner?.login} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] text-slate-500">{repo.owner?.login}/</div>
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="block truncate text-[13px] font-semibold text-slate-100 hover:text-teal-200"
                >
                  {repo.name}
                </a>
              </div>
              <TrendBadge delta={delta} />
            </div>

            <div className="mt-2.5 h-[64px]">
              {inView ? <Line data={sparkData(analytics.commit_activity)} options={sparkOptions} /> : <div className="skeleton h-full w-full" />}
            </div>

            <div className="mt-2 flex items-center justify-between text-[10.5px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Star size={10} className="text-amber-400/80" /> <span className="font-mono">{formatCount(repo.stargazers_count)}</span>
              </span>
              <span className="font-mono">{formatCount(total)} commits / yr</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-600">
        <Loader2 size={9} className="text-slate-700" />
        <span>Δ compares last 8 weeks vs the prior 8 weeks of commits</span>
        {source !== "live" ? <span className="text-amber-400/60">· using cached stats</span> : null}
      </div>
    </section>
  );
}
