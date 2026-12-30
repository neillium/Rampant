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
      <div className="flex h-dvh w-screen items-center justify-center bg-[var(--ui-bg)] p-6 font-mono text-[var(--ui-text)]">
        <div className="ui-panel w-full max-w-md border-[var(--ui-danger-border)] p-6">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ui-danger)]">
            Client Runtime Error
          </div>
          <h1 className="ms-header mt-2 text-lg font-bold text-[var(--ui-text)]">
            Rampant encountered an unexpected error
          </h1>
          <p className="ui-panel-inner mt-2 break-words bg-[var(--ui-bg)] p-3 text-xs text-[var(--ui-danger-text)]">
            {this.state.error.message || String(this.state.error)}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="ms-header ui-btn flex-1 px-4 py-2 text-xs font-bold uppercase tracking-wider"
            >
              Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleClearSavedRunAndReload}
              className="ms-header ui-btn-danger flex-1 px-4 py-2 text-xs font-bold uppercase tracking-wider"
            >
              Clear Active Run &amp; Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
