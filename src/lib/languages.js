// GitHub linguist-inspired language colors + helpers

export const LANGUAGE_COLORS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Dart: "#00B4AB",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  "Jupyter Notebook": "#DA5B0B",
  Scala: "#c22d40",
  Elixir: "#6e4a7e",
  Erlang: "#B83998",
  Haskell: "#5e5086",
  Zig: "#ec915c",
  Lua: "#000080",
  Nim: "#ffc200",
  "Objective-C": "#438eff",
  R: "#198CE7",
  Solidity: "#AA6746",
  Julia: "#a270ba",
  Perl: "#0298c3",
  OCaml: "#ef7a08",
  "F#": "#b845fc",
  Clojure: "#db5855",
  Assembly: "#6E4C13",
  "Common Lisp": "#3fb68b",
  HCL: "#844FBA",
  Nix: "#7e7eff",
  Makefile: "#427819",
  PowerShell: "#012456",
  Dockerfile: "#384d54",
  MDX: "#fcb32c",
  Astro: "#ff5a03",
  MDX2: "#fcb32c",
};

const FALLBACKS = ["#8b949e", "#22d3ee", "#a78bfa", "#f472b6", "#34d399", "#fbbf24", "#60a5fa"];

export function languageColor(lang) {
  if (!lang) return "#8b949e";
  if (LANGUAGE_COLORS[lang]) return LANGUAGE_COLORS[lang];
  let hash = 0;
  for (let i = 0; i < lang.length; i++) hash = (hash * 31 + lang.charCodeAt(i)) >>> 0;
  return FALLBACKS[hash % FALLBACKS.length];
}

export function topLanguages(items, limit = 12) {
  const map = new Map();
  for (const r of items) {
    if (!r.language) continue;
    const cur = map.get(r.language) || { name: r.language, count: 0, stars: 0 };
    cur.count += 1;
    cur.stars += r.stargazers_count || 0;
    map.set(r.language, cur);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || b.stars - a.stars).slice(0, limit);
}

// Languages commonly worth offering as quick filters even when not present in the current page
export const COMMON_LANGUAGES = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Rust",
  "Go",
  "Java",
  "C++",
  "C",
  "C#",
  "Ruby",
  "PHP",
  "Swift",
  "Kotlin",
  "Dart",
  "Shell",
  "Vue",
  "Svelte",
  "Jupyter Notebook",
  "Zig",
  "Lua",
  "Elixir",
  "Haskell",
  "Scala",
  "R",
  "Solidity",
  "HTML",
  "CSS",
];
