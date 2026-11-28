import React from "react";
import { FolderGit2 } from "lucide-react";

/** Avatar with graceful monogram fallback when images are unavailable. */
export default function Avatar({ src, name, size = 32, className = "", rounded = "rounded-lg" }) {
  const [ok, setOk] = React.useState(Boolean(src));
  const [loaded, setLoaded] = React.useState(false);
  const initial = (name || "?").charAt(0).toUpperCase();
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${rounded} bg-gradient-to-br from-teal-400/25 to-violet-500/25 ring-1 ring-white/10 ${className}`}
      style={{ width: size, height: size }}
    >
      {src && ok ? (
        <img
          src={src}
          alt={`${name} avatar`}
          width={size}
          height={size}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onLoad={() => setLoaded(true)}
          onError={() => setOk(false)}
          data-loaded={loaded ? "true" : "false"}
        />
      ) : null}
      <span
        className="absolute inset-0 grid place-items-center font-semibold text-teal-200"
        style={{ fontSize: Math.max(11, size * 0.42) }}
        aria-hidden="true"
      >
        {initial}
      </span>
    </div>
  );
}

export function ProjectGlyph({ size = 32, className = "" }) {
  return (
    <div
      className={`grid place-items-center rounded-lg bg-gradient-to-br from-teal-400/15 to-violet-500/15 text-teal-300 ring-1 ring-white/10 ${className}`}
      style={{ width: size, height: size }}
    >
      <FolderGit2 size={Math.round(size * 0.5)} strokeWidth={1.75} />
    </div>
  );
}
