import React from 'react';
import { Skull, RotateCcw, Home, AlertTriangle } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('RepReaper ErrorBoundary caught an unhandled error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback({
          error: this.state.error,
          resetError: this.handleReset,
        });
      }

      return (
        <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6 select-none">
          <div className="w-full max-w-lg bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-6 sm:p-8 text-center relative overflow-hidden shadow-2xl shadow-red-950/20">
            {/* Background Crimson Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-[#E10600]/10 rounded-full blur-3xl pointer-events-none" />

            {/* Icon */}
            <div className="relative mx-auto w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-[#333333] flex items-center justify-center mb-5 text-[#E10600] shadow-inner">
              <Skull className="w-8 h-8 text-[#E10600] animate-pulse" />
            </div>

            {/* Eyebrow */}
            <div className="flex items-center justify-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-[#E10600]" />
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                Crucible Disruption Detected
              </span>
            </div>

            {/* Title */}
            <h2 className="text-xl sm:text-2xl font-brand font-black text-white uppercase tracking-wide">
              The Crucible Stumbled
            </h2>

            {/* Message */}
            <p className="text-xs sm:text-sm text-[#A3A3A3] mt-2 mb-6 leading-relaxed max-w-sm mx-auto">
              An unexpected disturbance severed the render thread. Your profile data and progression remain safely sealed in the ledger.
            </p>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={this.handleReset}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white font-mono text-xs uppercase font-bold tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-red-950/50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry Page</span>
              </button>

              <button
                onClick={this.handleReload}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white border border-[#333333] font-mono text-xs uppercase font-bold tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <span>Reload App</span>
              </button>

              <a
                href="/dashboard"
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1F1F1F] hover:bg-[#2A2A2A] text-[#A3A3A3] hover:text-white border border-[#333333] font-mono text-xs uppercase font-bold tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Sanctuary</span>
              </a>
            </div>

            {/* Development Error Details */}
            {import.meta.env.DEV && this.state.error && (
              <details className="mt-6 text-left bg-[#0B0B0B] border border-[#2E2E2E] rounded-xl p-3 text-[11px] font-mono text-red-400 overflow-x-auto">
                <summary className="cursor-pointer text-zinc-400 hover:text-zinc-200 uppercase font-semibold">
                  Debug Stack Details
                </summary>
                <pre className="mt-2 whitespace-pre-wrap text-[10px] text-zinc-300">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
