import React from 'react';
import { RotateCcw, Home, AlertTriangle } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('RepReaper ErrorBoundary caught an error:', error, errorInfo);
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
        <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md bg-surface border border-line rounded-xl p-6 sm:p-8 text-center shadow-[var(--shadow-card)]">
            <div className="mx-auto w-12 h-12 rounded-xl rr-alert-danger flex items-center justify-center mb-4">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-ink">
              Something went wrong
            </h2>

            <p className="text-sm text-ink-2 mt-2 mb-6 leading-relaxed">
              This page ran into an unexpected error. Your saved workouts and profile data are safe.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Try again</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 text-ink border border-line text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Reload page</span>
              </button>

              <a
                href="/dashboard"
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink border border-line text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Dashboard</span>
              </a>
            </div>

            {import.meta.env.DEV && this.state.error && (
              <details className="mt-6 text-left bg-surface-2 border border-line rounded-lg p-3 text-xs font-mono text-brand-ink overflow-x-auto">
                <summary className="cursor-pointer text-ink-2 hover:text-ink font-semibold">
                  Error details
                </summary>
                <pre className="mt-2 whitespace-pre-wrap text-[11px] text-ink-2">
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
