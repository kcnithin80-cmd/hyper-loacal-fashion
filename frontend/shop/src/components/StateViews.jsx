import { AlertCircle, Inbox, RefreshCw } from "lucide-react";

export function StatusText({ status, label }) {
  return <span className={`status-text ${status}`}>{label || status}</span>;
}

export function LoadingCard({ rows = 4 }) {
  return (
    <div className="card" role="status" aria-label="Loading content">
      <div className="skeleton" style={{ height: 24, width: "35%", marginBottom: 20 }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 42, width: "100%" }} />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message, action }) {
  return (
    <div className="state-box">
      <Inbox size={32} strokeWidth={1.4} />
      <div className="serif" style={{ fontSize: 22, color: "var(--color-text)" }}>
        {title}
      </div>
      {message && <p style={{ margin: 0, maxWidth: 380 }}>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="card" role="alert">
      <div className="state-box error">
        <AlertCircle size={28} strokeWidth={1.6} />
        <p style={{ margin: 0, maxWidth: 440 }}>{message}</p>
        {onRetry && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
            <RefreshCw size={14} /> Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast ${toast.type === "error" ? "error" : ""}`} role="status" aria-live="polite">
      {toast.message}
    </div>
  );
}
