import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createComplaintApi, getComplaintsApi, getOrdersApi } from "../api/customerApi";
import { EmptyState, ErrorBanner, StatusBadge, Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatDateTime } from "../utils/format";

export default function ComplaintsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [complaints, setComplaints] = useState([]);
  const [orders, setOrders] = useState([]);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [orderId, setOrderId] = useState(location.state?.orderId ? String(location.state.orderId) : "");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [cData, oData] = await Promise.all([getComplaintsApi(), getOrdersApi()]);
      setComplaints(cData.results || []);
      setOrders(oData.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load support requests."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        subject: subject.trim(),
        description: description.trim(),
      };
      if (orderId) payload.order = Number(orderId);
      const created = await createComplaintApi(payload);
      setComplaints((prev) => [created, ...prev]);
      setSubject("");
      setDescription("");
      setOrderId("");
      showToast("Report submitted. Our admin team will review it shortly.");
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="container">
        <div className="card">
          <EmptyState
            title="Sign in for support"
            action={
              <Link to="/auth" state={{ from: "/support" }} className="btn btn-primary">
                Sign in
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 820 }}>
      <h1 className="page-title">Support &amp; complaints</h1>
      <p className="page-subtitle">Report an issue with an order or boutique — handled by our town admin team.</p>

      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: 28, display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 className="serif" style={{ fontSize: 24 }}>
          Raise a complaint
        </h2>
        {formError && <div className="error-inline">{formError}</div>}

        <div className="form-field">
          <label className="form-label" htmlFor="c-order">
            Related order (optional)
          </label>
          <select id="c-order" className="select" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
            <option value="">None / general</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                #{o.order_number} — {o.shop_name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="c-subject">
            Subject
          </label>
          <input
            id="c-subject"
            className="input"
            required
            placeholder="e.g. Wrong size reserved"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="c-desc">
            Details
          </label>
          <textarea
            id="c-desc"
            className="textarea"
            required
            placeholder="Share what happened so our team can help quickly..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="submit" className="btn btn-gold" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit report"}
          </button>
        </div>
      </form>

      <h2 className="serif" style={{ fontSize: 26, marginBottom: 14 }}>
        Your past reports
      </h2>

      {loading ? (
        <div className="skeleton" style={{ height: 140 }} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchData} />
      ) : complaints.length === 0 ? (
        <div className="card">
          <EmptyState title="No reports filed" message="Everything looks good so far!" />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {complaints.map((c) => (
            <div key={c.id} className="card" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 6 }}>
                <strong>{c.subject}</strong>
                <StatusBadge status={c.status} label={c.status_display} />
              </div>
              <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--color-text-muted)" }}>{c.description}</p>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {c.order_number ? `Order #${c.order_number} · ` : ""}
                {c.shop_name ? `${c.shop_name} · ` : ""}
                {formatDateTime(c.created_at)}
              </div>
            </div>
          ))}
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
}
