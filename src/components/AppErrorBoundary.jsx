import React from "react";
import { isChunkLoadError, reloadOnce } from "../utils/appHealth";

/**
 * Catches any crash while a page renders, so the user sees a clear message with a Reload button
 * instead of a blank white screen.
 *
 * A crash caused by an old file after a new deploy ("Failed to fetch dynamically imported
 * module") is fixed by reloading the page once, automatically.
 *
 * Inline styles on purpose: this must work even if the app's CSS failed to load.
 */
export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, showDetails: false };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info?.componentStack);
    if (isChunkLoadError(error)) reloadOnce();
  }

  render() {
    const { error, showDetails } = this.state;
    if (!error) return this.props.children;

    const updating = isChunkLoadError(error);
    const button = {
      padding: "10px 18px",
      borderRadius: 10,
      fontWeight: 700,
      fontSize: 14,
      cursor: "pointer",
      border: "1px solid #e2e8f0",
    };

    return (
      <div
        role="alert"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          background: "#f8fafc",
          fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: 440,
            width: "100%",
            background: "#fff",
            borderRadius: 16,
            padding: 28,
            boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 40, lineHeight: 1 }}>{updating ? "🔄" : "⚠️"}</div>
          <h1 style={{ margin: "14px 0 6px", fontSize: 20, color: "#0f172a" }}>
            {updating ? "A new version is available" : "Something went wrong on this page"}
          </h1>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#475569" }}>
            {updating
              ? "We updated the website. Please reload the page to continue."
              : "Please reload the page. Anything you already saved is safe. If this keeps happening, contact support and tell them what you clicked."}
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20, flexWrap: "wrap" }}>
            <button type="button" onClick={() => window.location.reload()} style={{ ...button, background: "#f97316", color: "#fff", border: "none" }}>
              Reload page
            </button>
            <button type="button" onClick={() => window.location.assign("/")} style={{ ...button, background: "#fff", color: "#0f172a" }}>
              Go to home
            </button>
          </div>
          {!updating && (
            <button
              type="button"
              onClick={() => this.setState({ showDetails: !showDetails })}
              style={{ marginTop: 16, background: "none", border: "none", color: "#94a3b8", fontSize: 12, cursor: "pointer" }}
            >
              {showDetails ? "Hide details" : "Show details for support"}
            </button>
          )}
          {showDetails && (
            <pre
              style={{
                marginTop: 8,
                textAlign: "left",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                fontSize: 11,
                color: "#64748b",
                background: "#f1f5f9",
                borderRadius: 8,
                padding: 10,
                maxHeight: 160,
                overflow: "auto",
              }}
            >
              {String(error?.message || error)}
            </pre>
          )}
        </div>
      </div>
    );
  }
}
