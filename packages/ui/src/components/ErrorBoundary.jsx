import React from 'react';
import { ErrorState } from './ErrorState.jsx';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <ErrorState
            title="Something went wrong"
            description="An unexpected UI error occurred. Please reload or return to the homepage."
            onRetry={() => {
              this.setState({ hasError: false, error: null });
              window.location.href = '/';
            }}
            retryLabel="Return to Home"
          />
        </div>
      );
    }
    return this.props.children;
  }
}
