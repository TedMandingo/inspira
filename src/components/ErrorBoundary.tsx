import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Inspira ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="wrap" style={{ paddingTop: 80 }}>
          <div className="empty">
            <h3>Something went wrong</h3>
            <p>{this.state.message}</p>
            <button
              type="button"
              className="btn btn-solid"
              onClick={() => window.location.reload()}
            >
              Reload Inspira
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
