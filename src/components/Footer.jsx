import React from "react";
import { Github, Star, Heart, Keyboard } from "lucide-react";
import Brand from "./Brand";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-ink-950/60">
      <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <Brand size={28} />
              <span className="text-[14px] font-bold text-white">RepoReach</span>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
              Discover trending open-source projects across 28 categories — from AI and Hardware to Cloud and Game Dev. Filter by language and stars, chart their
              momentum, and keep a private notebook of bookmarks and notes. Built with React, the GitHub REST API, Chart.js and Tailwind CSS.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-[11.5px] sm:grid-cols-3">
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">Data</div>
              <ul className="space-y-1.5 text-slate-500">
                <li>
                  <a href="https://docs.github.com/en/rest" target="_blank" rel="noreferrer noopener" className="hover:text-teal-300">
                    GitHub REST API v3
                  </a>
                </li>
                <li>
                  <a href="https://docs.github.com/en/rest/search" target="_blank" rel="noreferrer noopener" className="hover:text-teal-300">
                    Repository search
                  </a>
                </li>
                <li>
                  <a href="https://docs.github.com/en/rest/metrics/statistics" target="_blank" rel="noreferrer noopener" className="hover:text-teal-300">
                    Commit statistics
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">Stack</div>
              <ul className="space-y-1.5 text-slate-500">
                <li>React 18 + Vite</li>
                <li>Chart.js via react-chartjs-2</li>
                <li>Tailwind CSS</li>
              </ul>
            </div>
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">Shortcuts</div>
              <ul className="space-y-1.5 text-slate-500">
                <li className="flex items-center gap-1.5">
                  <Keyboard size={11} /> <kbd className="kbd">/</kbd> search
                </li>
                <li>
                  <kbd className="kbd">B</kbd> library
                </li>
                <li>
                  <kbd className="kbd">Esc</kbd> close panels
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="hairline my-5" />
        <div className="flex flex-col items-center justify-between gap-2 text-[10.5px] text-slate-600 sm:flex-row">
          <span className="inline-flex items-center gap-1">
            Built with <Heart size={10} className="text-rose-400/80" /> for the open-source community · MIT licensed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Star size={10} className="text-amber-400/70" /> Star counts © their respective owners · data via GitHub
            <a href="https://github.com" target="_blank" rel="noreferrer noopener" className="hover:text-slate-300" aria-label="GitHub">
              <Github size={11} />
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
