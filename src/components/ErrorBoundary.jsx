import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Keeps a failing widget (e.g. a chart) from taking down the whole dashboard.
 * Reset by changing the `resetKey` prop (e.g. the current filter signature).
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.warn("Widget crashed:", error?.message, info?.componentStack?.split("\n")[1]);
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-rose-400/25 bg-rose-400/[0.04] p-6 text-center ${this.props.className || ""}`}>
          <AlertTriangle size={18} className="text-rose-300" />
          <p className="text-[12px] text-slate-400">
            {this.props.label || "This widget"} couldn’t render.
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/[0.08]"
          >
            <RotateCcw size={11} /> Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
