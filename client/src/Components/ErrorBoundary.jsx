import React from 'react';

class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white text-purple-700">
        <p className="text-lg">Something went wrong.</p>
        <button
          onClick={() => window.location.assign('/')}
          className="px-4 py-2 rounded-md text-white bg-purple-700"
        >
          Reload
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
