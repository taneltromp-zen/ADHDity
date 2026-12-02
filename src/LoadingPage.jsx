import React from "react";

export function LoadingPage() {
  return (
    <main className="page-loading" aria-busy="true" aria-label="Loading page">
      <p role="status">Loading page…</p>
      <div aria-hidden="true" className="page-loading__bones">
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--subtitle" />
        <div className="skeleton skeleton--body" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line" />
      </div>
    </main>
  );
}

export class PageLoadBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="page-loading">
        <h1>This page couldn’t load</h1>
        <p>Please check your connection and try again.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
        <a href="/">Return to meal finder</a>
      </main>
    ) : (
      this.props.children
    );
  }
}
