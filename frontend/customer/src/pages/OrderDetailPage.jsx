import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Phone } from "lucide-react";
import { cancelOrderApi, getOrderDetailApi } from "../api/customerApi";
import { ErrorBanner, StatusBadge, Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatDateTime, formatINR } from "../utils/format";

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchOrder = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const data = await getOrderDetailApi(id);
      setOrder(data);
    } catch (err) {
      setError(extractErrorMessage(err, "Order not found."));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancel = async () => {
    if (!window.confirm("Cancel this reservation? Stock will be released back to the boutique.")) return;
    setCancelling(true);
    try {
      const updated = await cancelOrderApi(order.id, "Cancelled by customer.");
      setOrder(updated);
      showToast("Reservation cancelled.");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container">
        <ErrorBanner message={error || "Order not found."} onRetry={fetchOrder} />
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 820 }}>
      <Link to="/orders" className="header-link" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to orders
      </Link>

      {location.state?.justReserved && (
        <div className="card" style={{ marginBottom: 20, background: "var(--color-success-bg)", color: "var(--color-success)", padding: 16 }}>
          Reserved! Show the pickup code below at <strong>{order.shop_name}</strong> once the order is marked Ready.
        </div>
      )}

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>
              Order #{order.order_number}
            </h1>
            <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
              Placed {formatDateTime(order.created_at)}
            </div>
          </div>
          <StatusBadge status={order.status} label={order.status_display} />
        </div>

        {order.status !== "REJECTED" && order.status !== "CANCELLED" && (
          <div className="pickup-code-box">
            <div>
              <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--color-text-light-muted)" }}>
                Pickup code
              </div>
              <div style={{ fontSize: 13, color: "var(--color-text-light-muted)", marginTop: 2 }}>
                Share this code when collecting &amp; paying in store
              </div>
            </div>
            <div className="pickup-code-value">{order.pickup_code}</div>
          </div>
        )}

        {order.rejection_reason && (
          <div className="error-inline" style={{ margin: 0 }}>
            <strong>Shop note:</strong> {order.rejection_reason}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
          <strong style={{ fontSize: 16 }}>{order.shop_name}</strong>
          <span style={{ color: "var(--color-text-muted)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <MapPin size={14} /> {order.shop_address}
          </span>
          <span style={{ color: "var(--color-text-muted)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Phone size={14} /> {order.shop_phone}
          </span>
        </div>

        <div style={{ borderTop: "1px solid var(--color-border-subtle)", paddingTop: 16 }}>
          <h2 className="serif" style={{ fontSize: 22, marginBottom: 10 }}>
            Items
          </h2>
          {order.items.map((item) => (
            <div key={item.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: 14 }}>
              <span>
                <strong>{item.product_name}</strong> · {item.size} · {item.colour} ×{item.quantity}
              </span>
              <span>{formatINR(item.line_total)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--color-border-subtle)", paddingTop: 10, marginTop: 8, fontWeight: 600 }}>
            <span>Pay at pickup</span>
            <span style={{ color: "var(--color-gold-dark)" }}>{formatINR(order.total_amount)}</span>
          </div>
        </div>

        {order.status_logs?.length > 0 && (
          <div style={{ borderTop: "1px solid var(--color-border-subtle)", paddingTop: 16 }}>
            <h2 className="serif" style={{ fontSize: 22, marginBottom: 12 }}>
              Tracking timeline
            </h2>
            <ul className="timeline">
              {order.status_logs.map((log) => (
                <li key={log.id} className="timeline-item">
                  <strong>{log.to_status}</strong> {log.note ? `— ${log.note}` : ""}
                  <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                    {formatDateTime(log.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", borderTop: "1px solid var(--color-border-subtle)", paddingTop: 16 }}>
          <Link to="/support" state={{ orderId: order.id }} className="btn btn-outline btn-sm">
            Need help with this order?
          </Link>
          {order.status === "NEW" && (
            <button type="button" className="btn btn-danger btn-sm" disabled={cancelling} onClick={handleCancel}>
              {cancelling ? "Cancelling..." : "Cancel reservation"}
            </button>
          )}
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  );
}
