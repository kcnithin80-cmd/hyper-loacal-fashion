import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getOrdersApi } from "../api/customerApi";
import { EmptyState, ErrorBanner, StatusBadge } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatDateTime, formatINR } from "../utils/format";

export default function OrdersPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getOrdersApi();
      setOrders(data.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load orders."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  if (!user) {
    return (
      <div className="container">
        <div className="card">
          <EmptyState
            title="Sign in to track your orders"
            action={
              <Link to="/auth" state={{ from: "/orders" }} className="btn btn-primary">
                Sign in
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Your orders</h1>
      <p className="page-subtitle">Track reservations and view your 6-digit pickup codes.</p>

      {location.state?.placedCount > 1 && (
        <div className="card" style={{ marginBottom: 20, background: "var(--color-success-bg)", color: "var(--color-success)" }}>
          Placed {location.state.placedCount} pickup orders across boutiques! Tap any order below for its pickup code.
        </div>
      )}

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: 110 }} />
          ))}
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchOrders} />
      ) : orders.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No pickup orders yet"
            message="Reserve a piece to try on or pick up from a boutique in town."
            action={
              <Link to="/" className="btn btn-gold">
                Explore pieces
              </Link>
            }
          />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="card"
              style={{ textDecoration: "none", display: "block" }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
                <div>
                  <strong style={{ fontSize: 16 }}>#{order.order_number}</strong>{" "}
                  <span style={{ color: "var(--color-text-muted)" }}>· {order.shop_name}</span>
                  <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                    {formatDateTime(order.created_at)}
                  </div>
                </div>
                <StatusBadge status={order.status} label={order.status_display} />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <span style={{ fontSize: 14 }}>
                  {order.items.map((it) => `${it.product_name} · ${it.size} ×${it.quantity}`).join(", ")}
                </span>
                <strong style={{ color: "var(--color-gold-dark)" }}>
                  {formatINR(order.total_amount)}
                </strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
