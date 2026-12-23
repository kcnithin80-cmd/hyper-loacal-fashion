import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, Search } from "lucide-react";
import { getOwnerStockApi, updateVariantApi } from "../api/shopApi";
import { EmptyState, ErrorBanner, LoadingCard, Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatINR } from "../utils/format";

export default function StockPage() {
  const { shop } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lowOnly, setLowOnly] = useState(searchParams.get("low_stock") === "true");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  };

  const fetchStock = useCallback(async () => {
    if (!shop) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (lowOnly) params.low_stock = "true";
      if (search.trim()) params.search = search.trim();
      const data = await getOwnerStockApi(params);
      const list = data.results || [];
      setRows(list);
      const initial = {};
      list.forEach((r) => {
        initial[r.id] = String(r.stock_qty);
      });
      setDrafts(initial);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load inventory."));
    } finally {
      setLoading(false);
    }
  }, [shop, lowOnly, search]);

  useEffect(() => {
    const timer = setTimeout(fetchStock, 200);
    return () => clearTimeout(timer);
  }, [fetchStock]);

  const toggleLowOnly = () => {
    const nextVal = !lowOnly;
    setLowOnly(nextVal);
    const next = new URLSearchParams(searchParams);
    if (nextVal) next.set("low_stock", "true");
    else next.delete("low_stock");
    setSearchParams(next, { replace: true });
  };

  const saveStock = async (row) => {
    const parsed = Number(drafts[row.id]);
    if (!Number.isInteger(parsed) || parsed < 0) {
      showToast("Stock must be a whole number (0 or higher).", "error");
      return;
    }
    setSavingId(row.id);
    try {
      const updated = await updateVariantApi(row.id, { stock_qty: parsed });
      setRows((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                stock_qty: updated.stock_qty,
                is_low_stock: updated.stock_qty <= (shop?.low_stock_threshold ?? 3),
              }
            : r
        )
      );
      showToast(`Updated ${row.product_name} (${row.size}) to ${updated.stock_qty}.`);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSavingId(null);
    }
  };

  if (!shop) {
    return (
      <div className="card">
        <EmptyState
          title="No shop profile yet"
          message="Create your shop profile to manage stock quantities."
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
          <h1 className="page-title">Stock</h1>
          <p className="page-subtitle">
            Quickly adjust counts. Low stock alert threshold: <strong>{shop.low_stock_threshold}</strong> units.
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="chip-row">
          <button
            type="button"
            className={`chip ${!lowOnly ? "active" : ""}`}
            onClick={() => lowOnly && toggleLowOnly()}
          >
            All items
          </button>
          <button
            type="button"
            className={`chip ${lowOnly ? "active" : ""}`}
            onClick={() => !lowOnly && toggleLowOnly()}
          >
            Low stock only
          </button>
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="search-input"
            placeholder="Search by product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search stock"
          />
        </div>
      </div>

      {loading ? (
        <LoadingCard rows={6} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchStock} />
      ) : rows.length === 0 ? (
        <div className="card">
          <EmptyState
            title={lowOnly ? "No low-stock items" : "No inventory yet"}
            message={
              lowOnly
                ? "Everything is stocked above your threshold."
                : "Add products and variants to track stock levels here."
            }
          />
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Variant</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Quantity</th>
                  <th style={{ textAlign: "right" }}>Update</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const dirty = String(row.stock_qty) !== drafts[row.id];
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.product_name}</strong>
                        <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{row.category_name}</div>
                      </td>
                      <td>
                        <span className="color-swatch" style={{ background: row.colour_hex || "#ccc" }} />
                        {row.size} · {row.colour}
                      </td>
                      <td className="money">{formatINR(row.effective_price)}</td>
                      <td>
                        {row.stock_qty === 0 ? (
                          <span className="pill-badge danger">Out of stock</span>
                        ) : row.is_low_stock ? (
                          <span className="pill-badge">Low stock</span>
                        ) : (
                          <span className="pill-badge success">In stock</span>
                        )}
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          className="stock-input"
                          aria-label={`Stock quantity for ${row.product_name} ${row.size}`}
                          value={drafts[row.id] ?? ""}
                          onChange={(e) => setDrafts((prev) => ({ ...prev, [row.id]: e.target.value }))}
                        />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${dirty ? "btn-gold" : "btn-outline"}`}
                          disabled={savingId === row.id || !dirty}
                          onClick={() => saveStock(row)}
                        >
                          <Check size={14} /> {savingId === row.id ? "Saving..." : "Save"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </>
  );
}
