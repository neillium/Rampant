import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { error: null };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleClearSavedRunAndReload = (): void => {
    try {
      localStorage.removeItem('astral_shaman_run_v3');
      localStorage.removeItem('astral_shaman_run_v2');
      localStorage.removeItem('astral_shaman_run_v1');
    } catch {
      // Ignore storage failures
    }
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="flex h-dvh w-screen items-center justify-center bg-[#04060e] p-6 font-mono text-[#ECE6D4]">
        <div className="w-full max-w-md border-2 border-red-500/70 bg-[#0b101a] p-6 shadow-[0_0_32px_rgba(239,68,68,0.2)]">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-red-400">
            Client Runtime Error
          </div>
          <h1 className="mt-2 text-lg font-bold text-[#ECE6D4]">
            Rampant encountered an unexpected error
          </h1>
          <p className="mt-2 break-words border border-slate-800 bg-[#060911] p-3 text-xs text-red-300">
            {this.state.error.message || String(this.state.error)}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 border border-cyan-400/70 bg-cyan-950/70 px-4 py-2 text-xs font-bold uppercase tracking-wider text-cyan-200 hover:bg-cyan-900/70"
            >
              Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleClearSavedRunAndReload}
              className="flex-1 border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:border-slate-400"
            >
              Clear Active Run &amp; Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
