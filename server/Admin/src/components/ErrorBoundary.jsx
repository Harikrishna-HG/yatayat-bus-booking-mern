import React from 'react';

// Shown when a page breaks. `resetKey` clears the error when it changes, for example on navigation.
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(previous) {
    if (this.state.hasError && previous.resetKey !== this.props.resetKey) this.setState({ hasError: false });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl">Something went wrong</h1>
        <p className="text-muted">Nothing was lost. Loading the page again usually helps.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn-brand">Reload</button>
      </div>
    );
  }
}

export default ErrorBoundary;
