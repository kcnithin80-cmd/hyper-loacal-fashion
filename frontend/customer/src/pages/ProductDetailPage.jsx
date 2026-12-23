import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getProductDetailApi, reserveItemApi } from "../api/customerApi";
import DressSilhouette from "../components/DressSilhouette";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useLocationCoords } from "../context/LocationContext";
import { extractErrorMessage, formatDistance, formatINR } from "../utils/format";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { coords } = useLocationCoords();

  const [product, setProduct] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState(null); // { type: 'error'|'success', text }
  const [busy, setBusy] = useState(false);

  const fetchProduct = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getProductDetailApi(id, { lat: coords.lat, lng: coords.lng });
      setProduct(data);
      const variants = data.variants || [];
      const firstInStock = variants.find((v) => v.stock_qty > 0) || variants[0];
      if (firstInStock) {
        setSelectedSize(firstInStock.size);
        setSelectedVariantId(firstInStock.id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, "This piece is unavailable."));
    } finally {
      setLoading(false);
    }
  }, [id, coords]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const sizes = useMemo(() => {
    if (!product?.variants) return [];
    const seen = [];
    for (const v of product.variants) {
      if (!seen.includes(v.size)) seen.push(v.size);
    }
    return seen;
  }, [product]);

  const variantsForSize = useMemo(() => {
    if (!product?.variants || !selectedSize) return [];
    return product.variants.filter((v) => v.size === selectedSize);
  }, [product, selectedSize]);

  const selectedVariant = useMemo(
    () => product?.variants?.find((v) => v.id === selectedVariantId) || null,
    [product, selectedVariantId]
  );

  const handleSelectSize = (size) => {
    setSelectedSize(size);
    setActionMsg(null);
    const matches = (product?.variants || []).filter((v) => v.size === size);
    const preferred = matches.find((v) => v.stock_qty > 0) || matches[0];
    setSelectedVariantId(preferred?.id || null);
  };

  const handleReserveNow = async () => {
    if (!user) {
      navigate("/auth", { state: { from: `/products/${id}` } });
      return;
    }
    if (!selectedVariant) return;
    setBusy(true);
    setActionMsg(null);
    try {
      const order = await reserveItemApi(selectedVariant.id, 1);
      navigate(`/orders/${order.id}`, { state: { justReserved: true } });
    } catch (err) {
      setActionMsg({ type: "error", text: extractErrorMessage(err, "Could not reserve item.") });
      fetchProduct(); // Refresh live stock in case another shopper just took the last piece
    } finally {
      setBusy(false);
    }
  };

  const handleAddToBag = async () => {
    if (!user) {
      navigate("/auth", { state: { from: `/products/${id}` } });
      return;
    }
    if (!selectedVariant) return;
    setBusy(true);
    setActionMsg(null);
    try {
      await addItem(selectedVariant.id, 1);
      setActionMsg({
        type: "success",
        text: `Added ${product.name} (${selectedVariant.size} · ${selectedVariant.colour}) to your bag.`,
      });
    } catch (err) {
      setActionMsg({ type: "error", text: extractErrorMessage(err, "Could not add to bag.") });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="pdp-surface">
        <div className="container">
          <div className="pdp-grid" style={{ paddingTop: 40 }}>
            <div className="skeleton" style={{ aspectRatio: "4 / 4.4", borderRadius: 26, opacity: 0.16 }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="skeleton" style={{ height: 48, width: "75%", opacity: 0.16 }} />
              <div className="skeleton" style={{ height: 28, width: "40%", opacity: 0.16 }} />
              <div className="skeleton" style={{ height: 52, width: "60%", opacity: 0.16 }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="pdp-surface">
        <div className="container" style={{ paddingTop: 40 }}>
          <Link to="/" className="pdp-back">
            <ArrowLeft size={16} /> Back to explore
          </Link>
          <div className="pdp-alert error">{error || "Product not found."}</div>
        </div>
      </div>
    );
  }

  const images = product.images || [];
  const activeImage = images[activeImageIdx];
  const dist = formatDistance(product.shop?.distance_km);
  const priceToDisplay = selectedVariant ? selectedVariant.effective_price : product.base_price;
  const outOfStock = !selectedVariant || selectedVariant.stock_qty <= 0;

  return (
    <div className="pdp-surface">
      <div className="container">
        <Link to="/" className="pdp-back">
          <ArrowLeft size={16} /> Back to explore
        </Link>

        <div className="pdp-grid">
          <div>
            <div
              className="pdp-image-card"
              style={{ background: product.card_bg_hex || "#EAE3D8" }}
            >
              {activeImage ? (
                <img src={activeImage.image} alt={activeImage.alt_text || product.name} />
              ) : (
                <DressSilhouette
                  name={product.name}
                  color={selectedVariant?.colour_hex || undefined}
                  size={230}
                />
              )}
            </div>

            {images.length > 1 && (
              <div className="pdp-thumbs">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`pdp-thumb ${idx === activeImageIdx ? "active" : ""}`}
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                  >
                    <img src={img.image} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <h1 className="pdp-title">{product.name}</h1>

            <div className="pdp-price-row">
              <span className="pdp-price">{formatINR(priceToDisplay)}</span>
              <Link to={`/shops/${product.shop.id}`} className="pdp-shop-link">
                {product.shop.name}
                {dist ? ` · ${dist}` : ""}
              </Link>
            </div>

            {sizes.length > 0 && (
              <>
                <div className="pdp-label">Select size</div>
                <div className="size-row" role="radiogroup" aria-label="Choose size">
                  {sizes.map((size) => {
                    const hasStock = product.variants.some((v) => v.size === size && v.stock_qty > 0);
                    return (
                      <button
                        key={size}
                        type="button"
                        role="radio"
                        aria-checked={selectedSize === size}
                        disabled={!hasStock}
                        className={`size-chip ${selectedSize === size ? "active" : ""}`}
                        onClick={() => handleSelectSize(size)}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {variantsForSize.length > 0 && (
              <>
                <div className="pdp-label">Colour</div>
                <div className="colour-row">
                  {variantsForSize.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock_qty <= 0}
                      className={`colour-pill ${selectedVariantId === v.id ? "active" : ""}`}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setActionMsg(null);
                      }}
                    >
                      <span className="swatch-dot" style={{ background: v.colour_hex || "#555" }} />
                      {v.colour}
                      {v.stock_qty <= 0 ? " (Sold out)" : ""}
                    </button>
                  ))}
                </div>
              </>
            )}

            <p className="pdp-hint">
              {outOfStock
                ? "Currently out of stock"
                : selectedVariant.stock_qty <= 3
                ? `Try in store or pick up today · Only ${selectedVariant.stock_qty} left`
                : "Try in store or pick up today"}
            </p>

            {actionMsg && (
              <div className={`pdp-alert ${actionMsg.type}`} role="status">
                {actionMsg.text}
                {actionMsg.type === "success" && (
                  <>
                    {" "}
                    <Link to="/cart" style={{ color: "var(--color-gold-bright)", textDecoration: "underline" }}>
                      View bag
                    </Link>
                  </>
                )}
              </div>
            )}

            <div className="pdp-ctas">
              <button
                type="button"
                className="btn btn-gold"
                disabled={busy || outOfStock}
                onClick={handleReserveNow}
              >
                {busy ? "Please wait..." : "Reserve for pickup"}
              </button>
              <button
                type="button"
                className="btn btn-gold-outline"
                disabled={busy || outOfStock}
                onClick={handleAddToBag}
              >
                Add to bag
              </button>
            </div>

            {product.description && (
              <div className="pdp-desc">
                <div className="pdp-label">About this piece</div>
                <p style={{ margin: 0 }}>{product.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
