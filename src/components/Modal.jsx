import React, { useEffect } from "react";
import { X } from "lucide-react";

/** Lightweight modal with backdrop blur, Escape close and scroll lock. */
export default function Modal({ open, onClose, children, maxWidth = "max-w-2xl", labelledBy }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="overlay-in fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/70 p-4 pb-16 backdrop-blur-md sm:p-8"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
    >
      <div className={`panel-in relative w-full ${maxWidth} pt-2 sm:pt-6`}>{children}</div>
    </div>
  );
}

export function CloseButton({ onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className={`grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white ${className}`}
    >
      <X size={16} />
    </button>
  );
}
