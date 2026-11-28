import React from "react";

/**
 * RepoReach mark — a "reach" arc (radar sweep) with two orbiting nodes,
 * suggesting discovery + reach across the open-source ecosystem.
 */
export default function Brand({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="rr-grad" x1="6" y1="42" x2="42" y2="6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="rr-fill" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2dd4bf" stopOpacity="0.16" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="13" fill="#0d1117" stroke="url(#rr-grad)" strokeOpacity="0.55" strokeWidth="1.5" />
      <rect x="4" y="4" width="40" height="40" rx="10" fill="url(#rr-fill)" />
      {/* radar reach arcs */}
      <path d="M14 34a14 14 0 0 1 14-14" stroke="url(#rr-grad)" strokeWidth="2.6" strokeLinecap="round" opacity="0.95" />
      <path d="M14 34a21 21 0 0 1 21-21" stroke="url(#rr-grad)" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
      <path d="M14 34a7.5 7.5 0 0 1 7.5-7.5" stroke="url(#rr-grad)" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
      {/* signal origin + detected nodes */}
      <circle cx="14" cy="34" r="3.2" fill="#2dd4bf" />
      <circle cx="28" cy="20" r="2.5" fill="#8b5cf6" />
      <circle cx="35" cy="13" r="1.8" fill="#38bdf8" opacity="0.9" />
    </svg>
  );
}
