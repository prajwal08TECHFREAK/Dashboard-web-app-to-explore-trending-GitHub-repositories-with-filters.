// Curated categories for browse-by-topic.
// With a backend, each category maps to a real server-side GitHub search query.
// Without one, the same definitions search the bundled snapshot by its topics,
// repository name and description — so the standalone preview remains useful.
export const TOPIC_FILTERS = [
  // AI & data
  { id: "ai", label: "LLM / AI", topic: "llm", icon: "sparkles", terms: ["llm", "generative-ai", "artificial-intelligence", "ai"] },
  { id: "agents", label: "AI Agents", topic: "ai-agents", icon: "bot", terms: ["ai-agents", "agent", "autonomous"] },
  { id: "ml", label: "Machine Learning", topic: "machine-learning", icon: "brain", terms: ["machine-learning", "deep-learning", "ml"] },
  { id: "vision", label: "Computer Vision", topic: "computer-vision", icon: "eye", terms: ["computer-vision", "vision", "image-recognition"] },
  { id: "data", label: "Data", topic: "data", icon: "chart", terms: ["data", "analytics", "data-engineering"] },

  // Hardware & systems
  { id: "hardware", label: "Hardware", topic: "hardware", icon: "cpu", terms: ["hardware", "electronics", "arduino", "raspberry-pi"] },
  { id: "robotics", label: "Robotics", topic: "robotics", icon: "robot", terms: ["robotics", "robot", "autonomous-driving"] },
  { id: "iot", label: "IoT / Embedded", topic: "iot", icon: "radio", terms: ["iot", "embedded", "firmware", "microcontroller"] },
  { id: "cloud", label: "Cloud", topic: "cloud", icon: "cloud", terms: ["cloud", "cloud-native"] },
  { id: "kubernetes", label: "Kubernetes", topic: "kubernetes", icon: "boxes", terms: ["kubernetes", "k8s"] },
  { id: "selfhosted", label: "Self-hosted", topic: "self-hosted", icon: "server", terms: ["self-hosted", "selfhosted"] },
  { id: "observability", label: "Observability", topic: "observability", icon: "activity", terms: ["observability", "monitoring", "logging", "telemetry"] },

  // Product & developer workflow
  { id: "webdev", label: "Web Dev", topic: "webdev", icon: "globe", terms: ["webdev", "web-development", "web"] },
  { id: "react", label: "React", topic: "react", icon: "atom", terms: ["react", "reactjs"] },
  { id: "mobile", label: "Mobile", topic: "mobile", icon: "smartphone", terms: ["mobile", "android", "ios", "flutter", "react-native"] },
  { id: "games", label: "Game Dev", topic: "game-development", icon: "gamepad", terms: ["game-development", "gamedev", "game"] },
  { id: "devtools", label: "Dev Tools", topic: "developer-tools", icon: "wrench", terms: ["developer-tools", "devtools", "developer-tool"] },
  { id: "cli", label: "CLI", topic: "cli", icon: "terminal", terms: ["cli", "command-line"] },
  { id: "api", label: "APIs", topic: "api", icon: "network", terms: ["api", "rest", "graphql"] },
  { id: "database", label: "Databases", topic: "database", icon: "database", terms: ["database", "sql", "nosql"] },
  { id: "docs", label: "Documentation", topic: "documentation", icon: "book", terms: ["documentation", "docs", "knowledge-base"] },

  // Communities & languages
  { id: "design", label: "Design", topic: "design-system", icon: "palette", terms: ["design-system", "design", "ui", "ux"] },
  { id: "security", label: "Security", topic: "security", icon: "shield", terms: ["security", "cybersecurity", "infosec"] },
  { id: "blockchain", label: "Blockchain", topic: "blockchain", icon: "blocks", terms: ["blockchain", "web3", "ethereum", "crypto"] },
  { id: "rust", label: "Rust", language: "Rust", icon: "crab" },
  { id: "typescript", label: "TypeScript", language: "TypeScript", icon: "braces" },
  { id: "python", label: "Python", language: "Python", icon: "snake" },
  { id: "go", label: "Go", language: "Go", icon: "go" },
];

export function matchesTopic(repo, filter) {
  if (!filter) return true;
  if (filter.language) return repo.language === filter.language;

  const topics = (repo.topics || []).map((t) => String(t).toLowerCase());
  if (topics.includes(filter.topic)) return true;

  // Snapshot data may not contain every GitHub topic. Use intentional category
  // keywords as a graceful offline match, never a generic fuzzy match.
  const haystack = `${repo.full_name || ""} ${repo.name || ""} ${repo.description || ""} ${topics.join(" ")}`.toLowerCase();
  return (filter.terms || [filter.topic]).some((term) => haystack.includes(term.toLowerCase()));
}

export const TOPIC_BY_ID = Object.fromEntries(TOPIC_FILTERS.map((f) => [f.id, f]));
