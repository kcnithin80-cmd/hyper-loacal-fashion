import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { checkoutApi } from "../api/customerApi";
import DressSilhouette from "../components/DressSilhouette";
import { EmptyState, Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { extractErrorMessage, formatINR } from "../utils/format";

export default function CartPage() {
  const { user } = useAuth();
  const { cart, loading, updateItem, removeItem, refreshCart, clearLocalCart } = useCart();
  const navigate = useNavigate();
  const [note, setNote] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  if (!user) {
    return (
      <div className="container">
        <div className="card">
          <EmptyState
            title="Sign in to view your bag"
            message="Save pieces from local boutiques and reserve them for same-day pickup."
            action={
              <Link to="/auth" state={{ from: "/cart" }} className="btn btn-primary">
                Sign in
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const handleQty = async (item, delta) => {
    const next = item.quantity + delta;
    if (next < 1) return;
    try {
      await updateItem(item.id, next);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await removeItem(itemId);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    setError("");
    try {
      const res = await checkoutApi(note.trim());
      clearLocalCart();
      const first = res.orders?.[0];
      if (res.count === 1 && first) {
        navigate(`/orders/${first.id}`, { state: { justReserved: true } });
      } else {
        navigate("/orders", { state: { placedCount: res.count } });
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to place pickup order."));
      refreshCart().catch(() => {});
    } finally {
      setCheckingOut(false);
    }
  };

  const groups = cart.groups || [];

  return (
    <div className="container">
      <h1 className="page-title">Your bag</h1>
      <p className="page-subtitle">
        Pay at pickup in each boutique — no online payment required.
      </p>

      {loading && groups.length === 0 ? (
        <div className="skeleton" style={{ height: 220 }} />
      ) : groups.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Your bag is empty"
            message="Explore curated dresses and silhouettes from verified shops nearby."
            action={
              <Link to="/" className="btn btn-gold">
                Explore pieces
              </Link>
            }
          />
        </div>
      ) : (
        <div className="cart-layout">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {error && <div className="error-inline">{error}</div>}
            {groups.map((group) => (
              <section key={group.shop_id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
                  <div>
                    <h2 className="serif" style={{ fontSize: 26 }}>
                      {group.shop_name}
                    </h2>
                    <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                      Pickup: {group.shop_address}
                    </div>
                  </div>
                  <span style={{ fontWeight: 600, color: "var(--color-gold-dark)" }}>
                    {formatINR(group.subtotal)}
                  </span>
                </div>

                {group.items.map((item) => (
                  <div key={item.id} className="cart-item-row">
                    <Link to={`/products/${item.product_id}`} className="cart-thumb">
                      {item.primary_image ? (
                        <img src={item.primary_image} alt={item.product_name} />
                      ) : (
                        <DressSilhouette name={item.product_name} size={46} />
                      )}
                    </Link>

                    <div style={{ flex: 1, minWidth: 160 }}>
                      <Link to={`/products/${item.product_id}`} style={{ fontWeight: 600, textDecoration: "none" }}>
                        {item.product_name}
                      </Link>
                      <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                        {item.size} · {item.colour}
                      </div>
                      <div style={{ fontSize: 12, color: item.available_stock <= 2 ? "var(--color-danger)" : "var(--color-text-muted)" }}>
                        {item.available_stock} available
                      </div>
                    </div>

                    <div className="qty-control">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() => handleQty(item, -1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={item.quantity >= item.available_stock}
                        onClick={() => handleQty(item, 1)}
                      >
                        +
                      </button>
                    </div>

                    <div style={{ minWidth: 74, textAlign: "right", fontWeight: 600 }}>
                      {formatINR(item.line_total)}
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label={`Remove ${item.product_name}`}
                      onClick={() => handleRemove(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </section>
            ))}
          </div>

          <aside className="card" style={{ position: "sticky", top: 92 }}>
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 14 }}>
              Pickup summary
            </h2>

            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 14 }}>
              <span style={{ color: "var(--color-text-muted)" }}>Items ({cart.total_items})</span>
              <strong>{formatINR(cart.grand_total)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18, fontSize: 14 }}>
              <span style={{ color: "var(--color-text-muted)" }}>Pickup fee</span>
              <strong>Free</strong>
            </div>

            {groups.length > 1 && (
              <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "0 0 14px" }}>
                Your items span {groups.length} boutiques, so we’ll create {groups.length} separate pickup orders.
              </p>
            )}

            <div className="form-field" style={{ marginBottom: 18 }}>
              <label className="form-label" htmlFor="pickup-note">
                Note for the shop (optional)
              </label>
              <textarea
                id="pickup-note"
                className="textarea"
                placeholder="e.g. I’ll stop by around 6:30 PM"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="btn btn-gold"
              style={{ width: "100%", padding: "14px 20px" }}
              disabled={checkingOut}
              onClick={handleCheckout}
            >
              {checkingOut ? "Reserving..." : "Place pickup order"}
            </button>
            <p style={{ fontSize: 12, color: "var(--color-text-muted)", textAlign: "center", margin: "10px 0 0" }}>
              Try on and pay directly at each boutique.
            </p>
          </aside>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
}
