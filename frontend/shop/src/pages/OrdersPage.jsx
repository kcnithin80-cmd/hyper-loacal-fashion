import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import {
  acceptOrderApi,
  collectOrderApi,
  getOwnerOrdersApi,
  readyOrderApi,
  rejectOrderApi,
} from "../api/shopApi";
import Modal from "../components/Modal";
import { EmptyState, ErrorBanner, LoadingCard, StatusText, Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatDateTime, formatINR } from "../utils/format";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "NEW", label: "New" },
  { value: "PACKING", label: "Packing" },
  { value: "READY", label: "Ready" },
  { value: "COLLECTED", label: "Collected" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function OrdersPage() {
  const { shop } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [pickupCode, setPickupCode] = useState("");
  const [modalError, setModalError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchOrders = useCallback(async () => {
    if (!shop) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const data = await getOwnerOrdersApi(params);
      const list = data.results || [];
      setOrders(list);

      const openId = searchParams.get("open");
      if (openId) {
        const match = list.find((o) => String(o.id) === openId);
        if (match) setSelected(match);
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load orders."));
    } finally {
      setLoading(false);
    }
  }, [shop, statusFilter, search, searchParams]);

  useEffect(() => {
    const timer = setTimeout(fetchOrders, 200);
    return () => clearTimeout(timer);
  }, [fetchOrders]);

  const handleFilterClick = (val) => {
    setStatusFilter(val);
    const next = new URLSearchParams(searchParams);
    if (val) next.set("status", val);
    else next.delete("status");
    next.delete("open");
    setSearchParams(next, { replace: true });
  };

  const openOrder = (order) => {
    setSelected(order);
    setModalError("");
    setRejectNote("");
    setPickupCode("");
  };

  const runAction = async (actionFn, successMsg) => {
    setActionLoading(true);
    setModalError("");
    try {
      const updated = await actionFn();
      setSelected(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      showToast(successMsg);
    } catch (err) {
      setModalError(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  if (!shop) {
    return (
      <div className="card">
        <EmptyState
          title="No shop profile yet"
          message="Create your shop profile to start receiving pickup orders."
          action={
            <Link to="/settings" className="btn btn-gold">
              Create shop profile
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="page-subtitle">Accept, pack, and confirm in-store pickups.</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="chip-row" role="tablist" aria-label="Filter orders by status">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || "all"}
              type="button"
              role="tab"
              aria-selected={statusFilter === f.value}
              className={`chip ${statusFilter === f.value ? "active" : ""}`}
              onClick={() => handleFilterClick(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="search-input"
            placeholder="Search #order, item, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search orders"
          />
        </div>
      </div>

      {loading ? (
        <LoadingCard rows={5} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchOrders} />
      ) : orders.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No matching orders"
            message={
              statusFilter || search
                ? "Try clearing your filter or search term."
                : "New pickup reservations will appear here."
            }
          />
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Placed</th>
                  <th style={{ textAlign: "right" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="clickable" onClick={() => openOrder(order)}>
                    <td className="order-num">#{order.order_number}</td>
                    <td>{order.customer_name}</td>
                    <td>
                      {order.items.map((it) => `${it.product_name} · ${it.size} ×${it.quantity}`).join(", ")}
                    </td>
                    <td className="money">{formatINR(order.total_amount)}</td>
                    <td style={{ color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>
                      {formatDateTime(order.created_at)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <StatusText status={order.status} label={order.status_display} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <Modal title={`Order #${selected.order_number}`} onClose={() => setSelected(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{selected.customer_name}</div>
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  {selected.customer_phone || "No phone provided"} · {formatDateTime(selected.created_at)}
                </div>
              </div>
              <StatusText status={selected.status} label={selected.status_display} />
            </div>

            {selected.customer_note && (
              <div className="verify-banner" style={{ margin: 0 }}>
                <span>
                  <strong>Customer note:</strong> {selected.customer_note}
                </span>
              </div>
            )}

            {modalError && <div className="error-inline">{modalError}</div>}

            <div className="card" style={{ padding: 18 }}>
              <div className="table-wrap">
                <table className="data-table" style={{ minWidth: 360 }}>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Variant</th>
                      <th>Qty</th>
                      <th style={{ textAlign: "right" }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.items.map((item) => (
                      <tr key={item.id}>
                        <td>{item.product_name}</td>
                        <td>
                          {item.size} · {item.colour}
                        </td>
                        <td>{item.quantity}</td>
                        <td className="money" style={{ textAlign: "right" }}>
                          {formatINR(item.line_total)}
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={3} style={{ fontWeight: 600 }}>
                        Pay at pickup
                      </td>
                      <td className="money" style={{ textAlign: "right", fontWeight: 600 }}>
                        {formatINR(selected.total_amount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {selected.status === "NEW" && (
              <div className="card" style={{ padding: 18 }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="reject-note">
                    Optional rejection reason (stock is automatically restored if rejected)
                  </label>
                  <input
                    id="reject-note"
                    className="input"
                    placeholder="e.g. Damaged piece on rack"
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={actionLoading}
                    onClick={() =>
                      runAction(
                        () => rejectOrderApi(selected.id, rejectNote),
                        `Order #${selected.order_number} rejected and stock restored.`
                      )
                    }
                  >
                    Reject order
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold"
                    disabled={actionLoading}
                    onClick={() =>
                      runAction(
                        () => acceptOrderApi(selected.id),
                        `Order #${selected.order_number} accepted — now packing.`
                      )
                    }
                  >
                    Accept & pack
                  </button>
                </div>
              </div>
            )}

            {selected.status === "PACKING" && (
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-gold"
                  disabled={actionLoading}
                  onClick={() =>
                    runAction(
                      () => readyOrderApi(selected.id),
                      `Order #${selected.order_number} marked ready for pickup.`
                    )
                  }
                >
                  Mark ready for pickup
                </button>
              </div>
            )}

            {selected.status === "READY" && (
              <div className="card" style={{ padding: 18 }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="pickup-code">
                    Customer 6-digit pickup code (optional verification)
                  </label>
                  <input
                    id="pickup-code"
                    className="input"
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    value={pickupCode}
                    onChange={(e) => setPickupCode(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-gold"
                    disabled={actionLoading}
                    onClick={() =>
                      runAction(
                        () => collectOrderApi(selected.id, pickupCode ? { pickup_code: pickupCode } : {}),
                        `Order #${selected.order_number} marked collected.`
                      )
                    }
                  >
                    Confirm pickup & collected
                  </button>
                </div>
              </div>
            )}

            {selected.status_logs?.length > 0 && (
              <div>
                <h3 className="serif" style={{ fontSize: 20, marginBottom: 10 }}>
                  Timeline
                </h3>
                <ul className="timeline">
                  {selected.status_logs.map((log) => (
                    <li key={log.id} className="timeline-item">
                      <strong>{log.to_status}</strong> {log.note ? `— ${log.note}` : ""}
                      <div className="timeline-meta">
                        {formatDateTime(log.created_at)}
                        {log.changed_by_name ? ` · ${log.changed_by_name}` : ""}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Modal>
      )}

      <Toast toast={toast} />
    </>
  );
}
