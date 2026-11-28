import React, { useMemo, useState } from "react";
import {
  BarChart3,
  PieChart,
  GaugeCircle,
  CircleDot,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Focus,
} from "lucide-react";
import {
  ChartCard,
  LanguageMixChart,
  StarsByLanguageChart,
  IssuesChart,
  EngagementScatter,
} from "./Charts";
import { CloseButton, default as Modal } from "./Modal";
import { topLanguages } from "../lib/languages";
import { formatCount, median } from "../lib/format";
import ErrorBoundary from "./ErrorBoundary";

const SectionHeading = ({ icon: Icon, eyebrow, title, description, action }) => (
  <div className="mb-4 flex items-end justify-between gap-4">
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-teal-400/80">
        <Icon size={11} /> {eyebrow}
      </div>
      <h2 className="text-[19px] font-bold tracking-tight text-white sm:text-[21px]">{title}</h2>
      <p className="mt-0.5 max-w-xl text-[12px] text-slate-500">{description}</p>
    </div>
    {action}
  </div>
);

function ExpandChartButton({ title, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Open ${title} in focus view`}
      aria-label={`Open ${title} in focus view`}
      className="grid h-7 w-7 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-slate-500 transition-all hover:border-teal-400/40 hover:bg-teal-400/[0.10] hover:text-teal-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60"
    >
      <Maximize2 size={13} />
    </button>
  );
}

function AnalyticsChartCard({ chart, onExpand }) {
  const Icon = chart.icon;
  return (
    <ErrorBoundary label={`${chart.title} chart`}>
      <ChartCard
        title={chart.title}
        subtitle={chart.subtitle}
        className={chart.className || ""}
        right={
          <div className="flex items-center gap-2">
            <Icon size={15} className="text-slate-600" />
            <ExpandChartButton title={chart.title} onClick={() => onExpand(chart.id)} />
          </div>
        }
      >
        {chart.render(false)}
      </ChartCard>
    </ErrorBoundary>
  );
}

function ChartFocusModal({ chart, charts, onClose, onSelect }) {
  if (!chart) return null;
  const activeIndex = charts.findIndex((item) => item.id === chart.id);
  const previous = charts[(activeIndex - 1 + charts.length) % charts.length];
  const next = charts[(activeIndex + 1) % charts.length];
  const Icon = chart.icon;

  return (
    <Modal open={Boolean(chart)} onClose={onClose} maxWidth="max-w-6xl" labelledBy="analytics-focus-title">
      <div className="overflow-hidden rounded-2xl border border-teal-400/20 bg-ink-900 shadow-[0_24px_90px_rgba(0,0,0,0.5)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-gradient-to-r from-teal-400/[0.09] via-transparent to-violet-400/[0.06] px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-teal-400/20 bg-teal-400/[0.10] text-teal-200">
              <Icon size={17} />
            </div>
            <div className="min-w-0">
              <div className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-300/80">
                <Focus size={11} /> Analytics focus view
              </div>
              <h2 id="analytics-focus-title" className="truncate text-lg font-semibold text-white sm:text-xl">
                {chart.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">{chart.subtitle}</p>
            </div>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="px-5 pb-2 pt-4 sm:px-7 sm:pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
              Chart {activeIndex + 1} / {charts.length}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelect(previous.id)}
                className="btn-ghost !h-8 !rounded-lg !px-2.5 !text-[11px]"
                title={`View ${previous.title}`}
              >
                <ChevronLeft size={14} /> <span className="hidden sm:inline">Previous</span>
              </button>
              <button
                type="button"
                onClick={() => onSelect(next.id)}
                className="btn-ghost !h-8 !rounded-lg !px-2.5 !text-[11px]"
                title={`View ${next.title}`}
              >
                <span className="hidden sm:inline">Next</span> <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="mt-4 min-h-[360px] rounded-xl border border-white/[0.06] bg-ink-950/40 p-3 sm:mt-5 sm:min-h-[480px] sm:p-6">
            <ErrorBoundary label={`${chart.title} focus chart`}>{chart.render(true)}</ErrorBoundary>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] px-5 py-3 text-[10.5px] text-slate-500 sm:px-7">
          <span>Expanded chart for closer comparison</span>
          <span><kbd className="kbd">Esc</kbd> to close</span>
        </div>
      </div>
    </Modal>
  );
}

export default function AnalyticsSection({ repos }) {
  const [focusId, setFocusId] = useState(null);
  const langs = useMemo(() => topLanguages(repos, 12), [repos]);
  const medStars = median(repos.map((r) => r.stargazers_count || 0));
  const medForks = median(repos.map((r) => r.forks_count || 0));
  const totalIssues = repos.reduce((t, r) => t + (r.open_issues_count || 0), 0);
  const totalStars = repos.reduce((t, r) => t + (r.stargazers_count || 0), 0);
  const totalForks = repos.reduce((t, r) => t + (r.forks_count || 0), 0);
  const forkRatio = totalStars ? Math.round((totalForks / totalStars) * 100) : 0;
  const active = repos.filter((r) => r.pushed_at && Date.now() - new Date(r.pushed_at) < 7 * 864e5).length;

  const charts = useMemo(
    () => [
      {
        id: "language-mix",
        title: "Language mix",
        subtitle: "Share of repositories by primary language",
        icon: PieChart,
        className: "xl:col-span-1",
        render: (expanded) => <LanguageMixChart langs={langs} totalRepos={repos.length} expanded={expanded} />,
      },
      {
        id: "stars-by-language",
        title: "Stars by language",
        subtitle: "Where attention concentrates",
        icon: BarChart3,
        render: (expanded) => <StarsByLanguageChart langs={langs} height={expanded ? 480 : 236} />,
      },
      {
        id: "issue-hotspots",
        title: "Issue hotspots",
        subtitle: "Highest open issue + PR counts",
        icon: CircleDot,
        render: (expanded) => <IssuesChart repos={repos} height={expanded ? 480 : 236} />,
      },
      {
        id: "engagement-map",
        title: "Engagement map",
        subtitle: "Stars vs forks, log scale — outliers reach furthest",
        icon: GaugeCircle,
        render: (expanded) => <EngagementScatter repos={repos} height={expanded ? 480 : 236} />,
      },
    ],
    [langs, repos]
  );
  const focusedChart = charts.find((chart) => chart.id === focusId) || null;

  if (!repos.length) return null;

  return (
    <section id="analytics" className="scroll-mt-24">
      <SectionHeading
        icon={BarChart3}
        eyebrow="Portfolio analytics"
        title="What the current selection looks like"
        description="Charts update live with your filters — spot language leaders, issue hotspots and engagement outliers."
        action={
          <div className="hidden items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5 text-[10.5px] text-slate-500 sm:flex">
            <Maximize2 size={12} className="text-teal-300/80" /> Select <span className="text-slate-300">expand</span> on any chart
          </div>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Median stars", value: formatCount(medStars), icon: "★" },
          { label: "Median forks", value: formatCount(medForks), icon: "⑂" },
          { label: "Fork ratio", value: `${forkRatio}%`, icon: "◉" },
          { label: "Active this week", value: `${Math.round((active / repos.length) * 100)}%`, icon: "⚡" },
        ].map((s) => (
          <div key={s.label} className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
            <div>
              <div className="text-[9.5px] uppercase tracking-[0.14em] text-slate-600">{s.label}</div>
              <div className="mt-0.5 font-mono text-[15px] font-semibold text-slate-100">{s.value}</div>
            </div>
            <span className="text-[15px] text-slate-600">{s.icon}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {charts.map((chart) => <AnalyticsChartCard key={chart.id} chart={chart} onExpand={setFocusId} />)}
      </div>

      <ChartFocusModal chart={focusedChart} charts={charts} onClose={() => setFocusId(null)} onSelect={setFocusId} />
    </section>
  );
}
