import { AlertCircle, Inbox, RefreshCw } from "lucide-react";

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="product-grid" role="status" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="skeleton" style={{ aspectRatio: "4 / 4.2", marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 16, width: "70%", marginBottom: 6 }} />
          <div className="skeleton" style={{ height: 13, width: "52%", marginBottom: 6 }} />
          <div className="skeleton" style={{ height: 14, width: "30%" }} />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title = "Nothing found", message, action }) {
  return (
    <div className="state-box">
      <Inbox size={34} strokeWidth={1.3} />
      <div className="serif" style={{ fontSize: 24, color: "var(--color-text)" }}>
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
        <p style={{ margin: 0, maxWidth: 420 }}>{message}</p>
        {onRetry && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
            <RefreshCw size={14} /> Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function StatusBadge({ status, label }) {
  const cls =
    status === "COLLECTED" || status === "RESOLVED"
      ? "success"
      : status === "REJECTED" || status === "CANCELLED" || status === "DISMISSED"
      ? "danger"
      : "";
  return <span className={`pill-badge ${cls}`}>{label || status}</span>;
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast ${toast.type === "error" ? "error" : ""}`} role="status" aria-live="polite">
      {toast.message}
    </div>
  );
}
