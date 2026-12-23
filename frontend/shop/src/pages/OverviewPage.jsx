import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getDashboardApi } from "../api/shopApi";
import { EmptyState, ErrorBanner, LoadingCard, StatusText } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatINR } from "../utils/format";

export default function OverviewPage() {
  const { shop } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    if (!shop) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await getDashboardApi();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load dashboard summary."));
    } finally {
      setLoading(false);
    }
  }, [shop]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (!shop) {
    return (
      <div className="card">
        <EmptyState
          title="Set up your boutique"
          message="Create your shop profile first so you can add products, manage stock, and receive pickup orders."
          action={
            <Link to="/settings" className="btn btn-gold">
              Create shop profile
            </Link>
          }
        />
      </div>
    );
  }

  if (loading) {
    return (
      <>
        <div className="page-header">
          <div className="skeleton" style={{ height: 42, width: 320 }} />
        </div>
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="skeleton" style={{ height: 16, width: "55%" }} />
            <div className="skeleton" style={{ height: 38, width: "35%" }} />
          </div>
          <div className="kpi-card">
            <div className="skeleton" style={{ height: 16, width: "55%" }} />
            <div className="skeleton" style={{ height: 38, width: "35%" }} />
          </div>
          <div className="kpi-card">
            <div className="skeleton" style={{ height: 16, width: "55%" }} />
            <div className="skeleton" style={{ height: 38, width: "35%" }} />
          </div>
        </div>
        <LoadingCard rows={4} />
      </>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={fetchDashboard} />;
  }

  const kpis = data?.kpis || { orders_today: 0, ready_for_pickup: 0, low_stock_items: 0 };
  const recentOrders = data?.recent_orders || [];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Today at {data?.shop?.name || shop.name}</h1>
      </div>

      <section className="kpi-grid" aria-label="Today's metrics">
        <Link to="/orders" className="kpi-card">
          <span className="kpi-label">Orders today</span>
          <span className="kpi-value">{kpis.orders_today}</span>
        </Link>

        <Link to="/orders?status=READY" className="kpi-card">
          <span className="kpi-label">Ready for pickup</span>
          <span className="kpi-value">{kpis.ready_for_pickup}</span>
        </Link>

        <Link to="/stock?low_stock=true" className="kpi-card">
          <span className="kpi-label">Low stock items</span>
          <span className="kpi-value">{kpis.low_stock_items}</span>
        </Link>
      </section>

      <section className="card" aria-label="Recent orders">
        <div className="card-header">
          <h2 className="card-title">Recent orders</h2>
          <Link to="/orders" className="btn btn-outline btn-sm">
            View all
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            message="Once customers reserve pieces for pickup, they will appear right here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <tbody>
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="clickable"
                    onClick={() => navigate(`/orders?open=${order.id}`)}
                  >
                    <td className="order-num" style={{ width: "16%" }}>
                      #{order.order_number}
                    </td>
                    <td style={{ width: "44%" }}>{order.summary}</td>
                    <td className="money" style={{ width: "22%" }}>
                      {formatINR(order.total_amount)}
                    </td>
                    <td style={{ width: "18%", textAlign: "right" }}>
                      <StatusText status={order.status} label={order.status_display} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
