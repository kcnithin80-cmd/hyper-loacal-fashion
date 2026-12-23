import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Search } from "lucide-react";
import { getCategoriesApi, getProductsApi } from "../api/customerApi";
import DressSilhouette from "../components/DressSilhouette";
import { EmptyState, ErrorBanner, ProductGridSkeleton, Toast } from "../components/StateViews";
import { useLocationCoords } from "../context/LocationContext";
import { extractErrorMessage, formatDistance, formatINR } from "../utils/format";

const BRAND_NAME = import.meta.env.VITE_BRAND_NAME || "Your Brand";

export default function HomePage() {
  const { coords, radiusKm, setRadiusKm, locating, useDeviceLocation } = useLocationCoords();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [ordering, setOrdering] = useState("distance");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    getCategoriesApi()
      .then((data) => setCategories(data || []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        lat: coords.lat,
        lng: coords.lng,
        radius_km: radiusKm,
        ordering,
      };
      if (search.trim()) params.q = search.trim();
      if (selectedCat) params.category = selectedCat;
      if (sizeFilter) params.size = sizeFilter;
      if (maxPrice) params.max_price = maxPrice;
      if (inStockOnly) params.in_stock = true;
      const data = await getProductsApi(params);
      setProducts(data.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load nearby products."));
    } finally {
      setLoading(false);
    }
  }, [coords, radiusKm, ordering, search, selectedCat, sizeFilter, maxPrice, inStockOnly]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 220);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const handleUseLocation = async () => {
    const res = await useDeviceLocation();
    if (!res.ok) showToast(res.message, "error");
    else showToast("Updated to your current location.");
  };

  return (
    <div className="container">
      <section className="hero">
        <div className="hero-eyebrow">{BRAND_NAME}</div>
        <h1 className="hero-title">Style from your neighbourhood</h1>

        <div className="search-pill-wrap">
          <Search size={18} />
          <input
            type="search"
            className="search-pill"
            placeholder="Search dresses, shops..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search dresses and shops"
          />
        </div>

        <div className="category-row" role="tablist" aria-label="Categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCat === ""}
            className={`cat-pill ${selectedCat === "" ? "active" : ""}`}
            onClick={() => setSelectedCat("")}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCat === cat.slug}
              className={`cat-pill ${selectedCat === cat.slug ? "active" : ""}`}
              onClick={() => setSelectedCat(cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="filter-bar">
          <button
            type="button"
            className="location-chip"
            onClick={handleUseLocation}
            disabled={locating}
          >
            <MapPin size={14} />
            {locating ? "Locating..." : `${coords.label} · ${radiusKm} km`}
          </button>

          <select
            className="filter-select"
            aria-label="Search radius"
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
          >
            <option value={3}>Within 3 km</option>
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={15}>Within 15 km</option>
            <option value={50}>Entire town</option>
          </select>

          <select
            className="filter-select"
            aria-label="Filter by size"
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
          >
            <option value="">All sizes</option>
            <option value="S">Size S</option>
            <option value="M">Size M</option>
            <option value="L">Size L</option>
            <option value="XL">Size XL</option>
          </select>

          <select
            className="filter-select"
            aria-label="Max price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          >
            <option value="">Any price</option>
            <option value="2000">Under ₹2,000</option>
            <option value="3500">Under ₹3,500</option>
            <option value="5000">Under ₹5,000</option>
          </select>

          <select
            className="filter-select"
            aria-label="Sort products"
            value={ordering}
            onChange={(e) => setOrdering(e.target.value)}
          >
            <option value="distance">Nearest first</option>
            <option value="-created_at">Newest</option>
            <option value="price">Price: Low to high</option>
            <option value="-price">Price: High to low</option>
          </select>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, marginLeft: "auto", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            In stock only
          </label>
        </div>
      </section>

      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchProducts} />
      ) : products.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No matching pieces nearby"
            message="Try widening your radius or clearing a filter to see more from verified local boutiques."
            action={
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSearch("");
                  setSelectedCat("");
                  setSizeFilter("");
                  setMaxPrice("");
                  setInStockOnly(false);
                  setRadiusKm(15);
                }}
              >
                Reset filters
              </button>
            }
          />
        </div>
      ) : (
        <section className="product-grid" aria-label="Nearby boutique products">
          {products.map((product) => {
            const dist = formatDistance(product.distance_km);
            return (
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
                <div className="product-tile-meta">
                  {product.shop_name}
                  {dist ? ` · ${dist}` : ""}
                </div>
                <div className="product-tile-price">{formatINR(product.base_price)}</div>
              </Link>
            );
          })}
        </section>
      )}

      <Toast toast={toast} />
    </div>
  );
}
