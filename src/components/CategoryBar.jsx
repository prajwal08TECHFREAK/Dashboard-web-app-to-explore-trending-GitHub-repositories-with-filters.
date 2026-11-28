import React, { useRef } from "react";
import {
  Sparkles,
  Bot,
  Brain,
  Globe,
  Atom,
  Wrench,
  Terminal,
  Database,
  Boxes,
  Server,
  Palette,
  Shield,
  BarChart3,
  Braces,
  Code2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Cpu,
  Radio,
  Cloud,
  Activity,
  Eye,
  Smartphone,
  Gamepad2,
  Network,
  BookOpen,
  Blocks,
} from "lucide-react";
import { TOPIC_FILTERS } from "../lib/topics";

const ICONS = {
  sparkles: Sparkles,
  bot: Bot,
  brain: Brain,
  eye: Eye,
  globe: Globe,
  atom: Atom,
  wrench: Wrench,
  terminal: Terminal,
  database: Database,
  boxes: Boxes,
  crab: Code2,
  server: Server,
  palette: Palette,
  shield: Shield,
  chart: BarChart3,
  braces: Braces,
  snake: Code2,
  cpu: Cpu,
  robot: Bot,
  radio: Radio,
  cloud: Cloud,
  activity: Activity,
  smartphone: Smartphone,
  gamepad: Gamepad2,
  network: Network,
  book: BookOpen,
  blocks: Blocks,
  go: Code2,
};

/**
 * Horizontal category browser. Selecting a category triggers a real
 * server-side search scoped to that topic/language.
 */
export default function CategoryBar({ active, onSelect, disabled = false }) {
  const scrollerRef = useRef(null);

  const scrollBy = (dir) => {
    scrollerRef.current?.scrollBy({ left: dir * 420, behavior: "smooth" });
  };

  return (
    <div className="card p-3">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <Layers size={12} className="shrink-0 text-teal-300" />
          <span className="whitespace-nowrap text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Browse by category
          </span>
          <span className="hidden text-[10px] text-slate-600 sm:inline">· {TOPIC_FILTERS.length} live topic queries</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => scrollBy(-1)}
            className="grid h-6 w-6 place-items-center rounded-md text-slate-500 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Scroll categories left"
          >
            <ChevronLeft size={13} />
          </button>
          <button
            onClick={() => scrollBy(1)}
            className="grid h-6 w-6 place-items-center rounded-md text-slate-500 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Scroll categories right"
          >
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      <div ref={scrollerRef} className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => onSelect(null)}
          className={`group flex shrink-0 flex-col items-start gap-1.5 rounded-xl border px-3 py-2.5 transition-all ${
            !active
              ? "border-teal-400/40 bg-gradient-to-br from-teal-400/[0.14] to-emerald-400/[0.06] text-teal-200"
              : "border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/20 hover:bg-white/[0.05] hover:text-slate-200"
          }`}
          aria-pressed={!active}
        >
          <Layers size={14} className={!active ? "text-teal-300" : "text-slate-500"} />
          <span className="whitespace-nowrap text-[11.5px] font-medium">All repos</span>
        </button>

        {TOPIC_FILTERS.map((c) => {
          const Icon = ICONS[c.icon] || Code2;
          const isActive = active === c.id;
          return (
            <button
              key={c.id}
              onClick={() => onSelect(isActive ? null : c.id)}
              disabled={disabled}
              className={`group flex shrink-0 flex-col items-start gap-1.5 rounded-xl border px-3 py-2.5 transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                isActive
                  ? "border-teal-400/40 bg-gradient-to-br from-teal-400/[0.14] to-emerald-400/[0.06] text-teal-200"
                  : "border-white/[0.08] bg-white/[0.02] text-slate-400 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05] hover:text-slate-200"
              }`}
              aria-pressed={isActive}
              title={`Browse ${c.label}`}
            >
              <Icon size={14} className={isActive ? "text-teal-300" : "text-slate-500 group-hover:text-slate-300"} />
              <span className="whitespace-nowrap text-[11.5px] font-medium">{c.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
