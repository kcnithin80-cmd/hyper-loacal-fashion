import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Search } from "lucide-react";
import { getShopsApi } from "../api/customerApi";
import { EmptyState, ErrorBanner } from "../components/StateViews";
import { useLocationCoords } from "../context/LocationContext";
import { extractErrorMessage, formatDistance } from "../utils/format";

export default function ShopsPage() {
  const { coords, radiusKm } = useLocationCoords();
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchShops = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { lat: coords.lat, lng: coords.lng, radius_km: radiusKm, ordering: "distance" };
      if (search.trim()) params.search = search.trim();
      const data = await getShopsApi(params);
      setShops(data.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load nearby boutiques."));
    } finally {
      setLoading(false);
    }
  }, [coords, radiusKm, search]);

  useEffect(() => {
    const timer = setTimeout(fetchShops, 200);
    return () => clearTimeout(timer);
  }, [fetchShops]);

  return (
    <div className="container">
      <h1 className="page-title">Verified boutiques</h1>
      <p className="page-subtitle">
        Every shop listed here has been reviewed and approved for local pickup.
      </p>

      <div className="search-pill-wrap" style={{ marginBottom: 28 }}>
        <Search size={18} />
        <input
          type="search"
          className="search-pill"
          placeholder="Search shops or landmarks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search verified shops"
        />
      </div>

      {loading ? (
        <div className="shop-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: 180 }} />
          ))}
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchShops} />
      ) : shops.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No verified shops in range"
            message="Try clearing your search or expanding the radius on the Explore page."
          />
        </div>
      ) : (
        <div className="shop-grid">
          {shops.map((shop) => {
            const dist = formatDistance(shop.distance_km);
            return (
              <Link key={shop.id} to={`/shops/${shop.id}`} className="shop-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <h2 className="shop-name">{shop.name}</h2>
                  {dist && <span className="pill-badge">{dist}</span>}
                </div>
                {shop.description && (
                  <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: 13 }}>
                    {shop.description}
                  </p>
                )}
                <div style={{ fontSize: 13, color: "var(--color-text-muted)", display: "flex", gap: 6, alignItems: "center", marginTop: "auto" }}>
                  <MapPin size={14} />
                  <span>{shop.landmark ? `${shop.address} · ${shop.landmark}` : shop.address}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--color-text-muted)", display: "flex", gap: 6, alignItems: "center" }}>
                  <Phone size={14} />
                  <span>{shop.phone}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
