import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Map render error:", error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <div className="glass-panel max-w-sm rounded-2xl p-6">
            <h2 className="mb-1 text-base font-semibold text-white">
              Something went wrong
            </h2>
            <p className="text-sm text-slate-400">
              The map failed to load. Refresh the page to try again.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}