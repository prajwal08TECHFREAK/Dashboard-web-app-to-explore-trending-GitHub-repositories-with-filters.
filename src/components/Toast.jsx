import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, Bookmark, X } from "lucide-react";

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
  bookmark: Bookmark,
};

const STYLES = {
  success: "border-teal-400/30 text-teal-200",
  error: "border-rose-400/30 text-rose-200",
  info: "border-sky-400/30 text-sky-200",
  bookmark: "border-violet-400/30 text-violet-200",
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (message, type = "info", opts = {}) => {
      const id = Math.random().toString(36).slice(2);
      const toast = { id, message, type, action: opts.action || null };
      setToasts((t) => [...t.slice(-3), toast]);
      if (!opts.persist) setTimeout(() => dismiss(id), opts.duration ?? 2800);
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      toast: push,
      success: (m, o) => push(m, "success", o),
      error: (m, o) => push(m, "error", o),
      info: (m, o) => push(m, "info", o),
      bookmark: (m, o) => push(m, "bookmark", o),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-[min(92vw,380px)] flex-col gap-2">
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-ink-800/95 px-4 py-3 text-sm shadow-2xl backdrop-blur-md animate-fade-up ${STYLES[t.type] || STYLES.info}`}
              role="status"
            >
              <Icon size={17} className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1 text-slate-200">
                {t.message}
                {t.action ? (
                  <button
                    onClick={() => {
                      t.action.onClick?.();
                      dismiss(t.id);
                    }}
                    className="ml-2 font-semibold text-teal-300 underline-offset-2 hover:underline"
                  >
                    {t.action.label}
                  </button>
                ) : null}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                className="text-slate-500 transition-colors hover:text-slate-200"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
