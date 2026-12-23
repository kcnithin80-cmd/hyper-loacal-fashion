import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, MapPin, Phone } from "lucide-react";
import { getProductsApi, getShopDetailApi } from "../api/customerApi";
import DressSilhouette from "../components/DressSilhouette";
import { EmptyState, ErrorBanner, ProductGridSkeleton } from "../components/StateViews";
import { useLocationCoords } from "../context/LocationContext";
import { extractErrorMessage, formatDistance, formatINR } from "../utils/format";

export default function ShopDetailPage() {
  const { id } = useParams();
  const { coords } = useLocationCoords();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchShop = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [shopData, prodData] = await Promise.all([
        getShopDetailApi(id, { lat: coords.lat, lng: coords.lng }),
        getProductsApi({ shop: id, lat: coords.lat, lng: coords.lng, radius_km: 100 }),
      ]);
      setShop(shopData);
      setProducts(prodData.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, "This boutique could not be found."));
    } finally {
      setLoading(false);
    }
  }, [id, coords]);

  useEffect(() => {
    fetchShop();
  }, [fetchShop]);

  if (loading) {
    return (
      <div className="container">
        <div className="skeleton" style={{ height: 160, marginBottom: 28 }} />
        <ProductGridSkeleton count={4} />
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="container">
        <ErrorBanner message={error || "Boutique not found."} onRetry={fetchShop} />
      </div>
    );
  }

  const dist = formatDistance(shop.distance_km);

  return (
    <div className="container">
      <Link to="/shops" className="header-link" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to boutiques
      </Link>

      <section className="card" style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
          <h1 className="page-title" style={{ margin: 0 }}>
            {shop.name}
          </h1>
          {dist && <span className="pill-badge">{dist} away</span>}
        </div>
        {shop.description && (
          <p style={{ margin: "0 0 18px", color: "var(--color-text-muted)", maxWidth: 680 }}>
            {shop.description}
          </p>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, fontSize: 13, color: "var(--color-text-muted)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <MapPin size={15} /> {shop.address}
            {shop.landmark ? ` (${shop.landmark})` : ""}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Phone size={15} /> {shop.phone}
          </span>
          {shop.opening_hours?.mon_sat && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Clock size={15} /> Mon–Sat: {shop.opening_hours.mon_sat}
              {shop.opening_hours.sun ? ` · Sun: ${shop.opening_hours.sun}` : ""}
            </span>
          )}
        </div>
      </section>

      <h2 className="serif" style={{ fontSize: 28, marginBottom: 20 }}>
        Available pieces
      </h2>

      {products.length === 0 ? (
        <div className="card">
          <EmptyState title="No items listed yet" message="Check back soon for new arrivals from this boutique." />
        </div>
      ) : (
        <section className="product-grid">
          {products.map((product) => (
            <Link key={product.id} to={`/products/${product.id}`} className="product-tile">
              <div
                className="product-tile-media"
                style={{ background: product.card_bg_hex || "#EFECE6" }}
              >
                {product.primary_image ? (
                  <img src={product.primary_image} alt={product.name} />
                ) : (
                  <DressSilhouette name={product.name} size={135} />
                )}
              </div>
              <div className="product-tile-name">{product.name}</div>
              <div className="product-tile-price">{formatINR(product.base_price)}</div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
