// Shared Chart.js theming and dataset builders
import { LANGUAGE_COLORS, languageColor } from "./languages";
import { formatCount } from "./format";

export const CHART_FONTS = {
  family: "'Inter', ui-sans-serif, system-ui, sans-serif",
};

export const GRID_COLOR = "rgba(148, 163, 184, 0.09)";
export const TICK_COLOR = "rgba(148, 163, 184, 0.75)";

export const baseScales = {
  x: {
    grid: { color: GRID_COLOR, drawBorder: false },
    ticks: { color: TICK_COLOR, font: { family: CHART_FONTS.family, size: 11 } },
    border: { display: false },
  },
  y: {
    grid: { color: GRID_COLOR, drawBorder: false },
    ticks: {
      color: TICK_COLOR,
      font: { family: CHART_FONTS.family, size: 11 },
      callback: (v) => formatCount(v),
      maxTicksLimit: 6,
    },
    border: { display: false },
    beginAtZero: true,
  },
};

export const baseLegend = {
  labels: {
    color: "#cbd5e1",
    boxWidth: 8,
    boxHeight: 8,
    usePointStyle: true,
    pointStyle: "circle",
    padding: 14,
    font: { family: CHART_FONTS.family, size: 11 },
  },
};

export const tooltipStyle = {
  backgroundColor: "rgba(13, 17, 23, 0.96)",
  borderColor: "rgba(148, 163, 184, 0.2)",
  borderWidth: 1,
  titleColor: "#f1f5f9",
  bodyColor: "#cbd5e1",
  padding: 10,
  cornerRadius: 10,
  displayColors: true,
  boxWidth: 7,
  boxHeight: 7,
  boxPadding: 4,
  titleFont: { family: CHART_FONTS.family, size: 12, weight: "600" },
  bodyFont: { family: CHART_FONTS.family, size: 11.5 },
};

/** Doughnut data: repo counts per language within a result set. */
export function languageDoughnut(langs) {
  return {
    labels: langs.map((l) => l.name),
    datasets: [
      {
        data: langs.map((l) => l.count),
        backgroundColor: langs.map((l) => languageColor(l.name)),
        borderColor: "rgba(13, 17, 23, 0.9)",
        borderWidth: 3,
        hoverOffset: 6,
      },
    ],
  };
}

/** Horizontal bar: total stars by language. */
export function starsByLanguageBar(langs) {
  return {
    labels: langs.map((l) => l.name),
    datasets: [
      {
        label: "Total stars",
        data: langs.map((l) => l.stars),
        backgroundColor: langs.map((l) => `${languageColor(l.name)}cc`),
        hoverBackgroundColor: langs.map((l) => languageColor(l.name)),
        borderRadius: 6,
        borderSkipped: false,
        barThickness: 14,
      },
    ],
  };
}

/** Horizontal bar: top repos by open issues. */
export function issuesBar(repos) {
  const top = [...repos].sort((a, b) => b.open_issues_count - a.open_issues_count).slice(0, 6);
  return {
    labels: top.map((r) => r.name),
    datasets: [
      {
        label: "Open issues / PRs",
        data: top.map((r) => r.open_issues_count),
        backgroundColor: "rgba(251, 146, 60, 0.72)",
        hoverBackgroundColor: "rgba(251, 146, 60, 1)",
        borderRadius: 6,
        borderSkipped: false,
        maxBarThickness: 20,
      },
    ],
  };
}

/** Scatter: stars vs forks — shows community engagement spread. */
export function starsForksScatter(repos) {
  const pts = repos
    .filter((r) => r.stargazers_count > 0)
    .slice(0, 120)
    .map((r) => ({ x: r.stargazers_count, y: r.forks_count, repo: r.full_name, language: r.language }));
  return {
    datasets: [
      {
        label: "Repositories",
        data: pts,
        backgroundColor: pts.map((p) => `${languageColor(p.language)}b3`),
        borderColor: pts.map((p) => languageColor(p.language)),
        borderWidth: 1,
        pointRadius: 5,
        pointHoverRadius: 8,
      },
    ],
  };
}

/** Weekly commit activity → line chart. */
export function commitActivityLine(activity, label = "Commits / week") {
  const weeks = activity || [];
  return {
    labels: weeks.map((w) => {
      const d = new Date(w.week * 1000);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }),
    datasets: [
      {
        label,
        data: weeks.map((w) => w.total),
        borderColor: "#2dd4bf",
        backgroundColor: (ctx) => {
          const { chart } = ctx;
          if (!chart.chartArea) return "rgba(45,212,191,0.15)";
          const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
          g.addColorStop(0, "rgba(45,212,191,0.28)");
          g.addColorStop(1, "rgba(45,212,191,0.0)");
          return g;
        },
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: "#2dd4bf",
        pointHoverBorderColor: "#042f2e",
        borderWidth: 2,
      },
    ],
  };
}

export const LANGUAGE_SWATCH = LANGUAGE_COLORS;
