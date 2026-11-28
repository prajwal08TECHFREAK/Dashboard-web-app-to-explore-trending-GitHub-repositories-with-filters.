import React, { useMemo } from "react";
import { Doughnut, Bar, Scatter, Line } from "react-chartjs-2";
import "../lib/chartSetup";
import {
  baseScales,
  baseLegend,
  tooltipStyle,
  languageDoughnut,
  starsByLanguageBar,
  issuesBar,
  starsForksScatter,
  commitActivityLine,
} from "../lib/chartTheme";
import { languageColor } from "../lib/languages";
import { formatCount } from "../lib/format";

export function ChartCard({ title, subtitle, right, children, className = "" }) {
  return (
    <section className={`card flex flex-col p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[13.5px] font-semibold text-slate-100">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{subtitle}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

/** Language mix doughnut + legend list. */
export function LanguageMixChart({ langs, totalRepos = 0, expanded = false }) {
  const top = langs.slice(0, 9);
  const topSum = top.reduce((t, l) => t + l.count, 0);
  const otherCount = Math.max(0, totalRepos - topSum);
  const all = otherCount > 0 ? [...top, { name: "Other / none", count: otherCount, other: true }] : top;
  const total = totalRepos || topSum;

  const data = useMemo(
    () => ({
      labels: all.map((l) => l.name),
      datasets: [
        {
          data: all.map((l) => l.count),
          backgroundColor: all.map((l) => (l.other ? "#475569" : languageColor(l.name))),
          borderColor: "rgba(13, 17, 23, 0.9)",
          borderWidth: 3,
          hoverOffset: 6,
        },
      ],
    }),
    [langs, totalRepos]
  );

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "68%",
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipStyle,
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.parsed} repos (${Math.round((ctx.parsed / total) * 100)}%)`,
        },
      },
    },
  };

  return (
    <div className={`flex flex-col items-center gap-4 ${expanded ? "lg:flex-row lg:gap-10" : "lg:flex-row"}`}>
      <div className={`relative shrink-0 ${expanded ? "h-[280px] w-[280px] sm:h-[360px] sm:w-[360px]" : "h-[150px] w-[150px]"}`}>
        <Doughnut data={data} options={options} />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-mono font-semibold leading-none text-white ${expanded ? "text-[42px]" : "text-[21px]"}`}>{total}</span>
          <span className={`mt-1 uppercase tracking-[0.14em] text-slate-500 ${expanded ? "text-[11px]" : "text-[9.5px]"}`}>repos</span>
        </div>
      </div>
      <ul className={`grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-1.5 ${expanded ? "text-sm lg:grid-cols-2" : "xl:grid-cols-1"}`}>
        {all.map((l) => (
          <li key={l.name} className="flex min-w-0 items-center gap-1.5 text-[11px]">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: l.other ? "#475569" : languageColor(l.name) }}
            />
            <span className="min-w-0 truncate text-slate-300">{l.name}</span>
            <span className="ml-auto shrink-0 pl-1 font-mono text-[10px] text-slate-500">
              {Math.round((l.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Stars aggregated by language. */
export function StarsByLanguageChart({ langs, height = 236 }) {
  const data = useMemo(() => starsByLanguageBar(langs.slice(0, 8)), [langs]);
  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipStyle,
        callbacks: { label: (ctx) => ` ★ ${formatCount(ctx.parsed.x)} total stars` },
      },
    },
    scales: {
      x: { ...baseScales.y, ticks: { ...baseScales.y.ticks, callback: (v) => formatCount(v) } },
      y: {
        ...baseScales.x,
        grid: { display: false },
        ticks: { ...baseScales.x.ticks, font: { size: 10.5 } },
      },
    },
  };
  return (
    <div style={{ height }}>
      <Bar data={data} options={options} />
    </div>
  );
}

/** Top repos by open issues. */
export function IssuesChart({ repos, height = 236 }) {
  const data = useMemo(() => issuesBar(repos), [repos]);
  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipStyle,
        callbacks: {
          label: (ctx) => ` ${formatCount(ctx.parsed.x)} open issues & PRs`,
        },
      },
    },
    scales: {
      x: {
        ...baseScales.y,
        ticks: { ...baseScales.y.ticks, maxTicksLimit: 4, font: { size: 9.5 } },
      },
      y: {
        ...baseScales.x,
        grid: { display: false },
        ticks: {
          ...baseScales.x.ticks,
          autoSkip: false,
          font: { size: 10 },
          callback: function (value) {
            const label = this.getLabelForValue(value) || "";
            return label.length > 16 ? label.slice(0, 15) + "…" : label;
          },
        },
      },
    },
  };
  return (
    <div style={{ height }}>
      <Bar data={data} options={options} />
    </div>
  );
}

/** Stars vs forks scatter. */
export function EngagementScatter({ repos, height = 236 }) {
  const data = useMemo(() => starsForksScatter(repos), [repos]);
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipStyle,
        callbacks: {
          label: (ctx) => ` ${ctx.raw.repo} — ★ ${formatCount(ctx.raw.x)} · ⑂ ${formatCount(ctx.raw.y)}`,
        },
      },
    },
    scales: {
      x: {
        ...baseScales.x,
        title: { display: true, text: "Stars (log scale)", color: "#64748b", font: { size: 9.5 } },
        type: "logarithmic",
        ticks: {
          ...baseScales.x.ticks,
          maxRotation: 0,
          maxTicksLimit: 5,
          callback: (v) => formatCount(v),
        },
      },
      y: {
        ...baseScales.y,
        title: { display: true, text: "Forks", color: "#64748b", font: { size: 9.5 } },
        type: "logarithmic",
        ticks: { ...baseScales.y.ticks, maxTicksLimit: 5 },
      },
    },
  };
  return (
    <div style={{ height }}>
      <Scatter data={data} options={options} />
    </div>
  );
}

/** Weekly commits line for a single repo (used in detail drawer). */
export function CommitTrendLine({ activity, height = 180 }) {
  const data = useMemo(() => commitActivityLine(activity), [activity]);
  const total = (activity || []).reduce((t, w) => t + w.total, 0);
  const options = {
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
      x: {
        ...baseScales.x,
        grid: { display: false },
        ticks: { ...baseScales.x.ticks, maxTicksLimit: 7, maxRotation: 0, font: { size: 9.5 } },
      },
      y: { ...baseScales.y, ticks: { ...baseScales.y.ticks, maxTicksLimit: 4 } },
    },
  };
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[10.5px] text-slate-500">52-week commit activity</span>
        <span className="font-mono text-[11px] text-teal-300">{formatCount(total)} commits</span>
      </div>
      <div style={{ height }}>
        <Line data={data} options={options} />
      </div>
    </div>
  );
}

/** "Momentum" bars — commits per month aggregated from weekly activity. */
export function MonthlyMomentum({ activity }) {
  const monthly = useMemo(() => {
    const buckets = new Map();
    for (const w of activity || []) {
      const d = new Date(w.week * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.set(key, (buckets.get(key) || 0) + w.total);
    }
    const entries = [...buckets.entries()].slice(-12);
    return { labels: entries.map(([k]) => k.slice(5)), values: entries.map(([, v]) => v) };
  }, [activity]);

  const data = {
    labels: monthly.labels,
    datasets: [
      {
        label: "Commits",
        data: monthly.values,
        backgroundColor: "rgba(45, 212, 191, 0.6)",
        hoverBackgroundColor: "#2dd4bf",
        borderRadius: 4,
        maxBarThickness: 18,
      },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: tooltipStyle },
    scales: {
      x: { ...baseScales.x, grid: { display: false }, ticks: { ...baseScales.x.ticks, font: { size: 9.5 } } },
      y: { ...baseScales.y, ticks: { ...baseScales.y.ticks, maxTicksLimit: 4 } },
    },
  };
  return (
    <div className="h-[120px]">
      <Bar data={data} options={options} />
    </div>
  );
}

export { baseLegend, tooltipStyle };
