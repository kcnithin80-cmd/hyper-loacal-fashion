import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ImagePlus, Layers, Pencil, Plus, Search, Shirt, Trash2 } from "lucide-react";
import {
  archiveProductApi,
  createProductApi,
  createVariantApi,
  deleteProductImageApi,
  deleteVariantApi,
  getCategoriesApi,
  getOwnerProductsApi,
  updateProductApi,
  updateVariantApi,
  uploadProductImageApi,
} from "../api/shopApi";
import Modal from "../components/Modal";
import { EmptyState, ErrorBanner, LoadingCard, Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, formatINR } from "../utils/format";

const EMPTY_PRODUCT = {
  name: "",
  category: "",
  base_price: "",
  card_bg_hex: "#EFECE6",
  description: "",
  is_active: true,
};

const EMPTY_VARIANT = {
  size: "M",
  colour: "",
  colour_hex: "#5C1F2E",
  stock_qty: "1",
  price_override: "",
};

export default function ProductsPage() {
  const { shop } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  // Create / Edit product modal
  const [productModal, setProductModal] = useState(null); // null | { mode: 'create'|'edit', product? }
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Variants & Images modal
  const [manageProduct, setManageProduct] = useState(null);
  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT);
  const [uploading, setUploading] = useState(false);
  const [manageError, setManageError] = useState("");

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchData = useCallback(async () => {
    if (!shop) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [prodData, catData] = await Promise.all([
        getOwnerProductsApi(search.trim() ? { search: search.trim() } : {}),
        getCategoriesApi(),
      ]);
      const list = prodData.results || [];
      setProducts(list);
      setCategories(catData || []);
      setManageProduct((prev) => (prev ? list.find((p) => p.id === prev.id) || prev : null));
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load products."));
    } finally {
      setLoading(false);
    }
  }, [shop, search]);

  useEffect(() => {
    const timer = setTimeout(fetchData, 200);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const openCreateModal = () => {
    setProductForm({
      ...EMPTY_PRODUCT,
      category: categories[0]?.id || "",
    });
    setFormError("");
    setProductModal({ mode: "create" });
  };

  const openEditModal = (product) => {
    setProductForm({
      name: product.name,
      category: product.category,
      base_price: product.base_price,
      card_bg_hex: product.card_bg_hex || "#EFECE6",
      description: product.description || "",
      is_active: product.is_active,
    });
    setFormError("");
    setProductModal({ mode: "edit", product });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      if (productModal.mode === "create") {
        await createProductApi({
          ...productForm,
          category: Number(productForm.category),
          base_price: Number(productForm.base_price),
        });
        showToast("Product added. Now add sizes, colours, and images.");
      } else {
        await updateProductApi(productModal.product.id, {
          ...productForm,
          category: Number(productForm.category),
          base_price: Number(productForm.base_price),
        });
        showToast("Product updated.");
      }
      setProductModal(null);
      fetchData();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (product) => {
    if (!window.confirm(`Hide "${product.name}" from customers?`)) return;
    try {
      await archiveProductApi(product.id);
      showToast(`"${product.name}" archived.`);
      fetchData();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleAddVariant = async (e) => {
    e.preventDefault();
    if (!manageProduct) return;
    setManageError("");
    try {
      await createVariantApi(manageProduct.id, {
        size: variantForm.size.trim(),
        colour: variantForm.colour.trim(),
        colour_hex: variantForm.colour_hex,
        stock_qty: Number(variantForm.stock_qty),
        price_override: variantForm.price_override ? Number(variantForm.price_override) : null,
      });
      setVariantForm(EMPTY_VARIANT);
      showToast("Variant added.");
      fetchData();
    } catch (err) {
      setManageError(extractErrorMessage(err));
    }
  };

  const handleToggleVariant = async (variant) => {
    try {
      await updateVariantApi(variant.id, { is_active: !variant.is_active });
      fetchData();
    } catch (err) {
      setManageError(extractErrorMessage(err));
    }
  };

  const handleRemoveVariant = async (variant) => {
    try {
      await deleteVariantApi(variant.id);
      showToast("Variant deactivated.");
      fetchData();
    } catch (err) {
      setManageError(extractErrorMessage(err));
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !manageProduct) return;
    setUploading(true);
    setManageError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("alt_text", manageProduct.name);
      await uploadProductImageApi(manageProduct.id, fd);
      showToast("Image uploaded.");
      fetchData();
    } catch (err) {
      setManageError(extractErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!manageProduct) return;
    try {
      await deleteProductImageApi(manageProduct.id, imageId);
      showToast("Image removed.");
      fetchData();
    } catch (err) {
      setManageError(extractErrorMessage(err));
    }
  };

  if (!shop) {
    return (
      <div className="card">
        <EmptyState
          title="No shop profile yet"
          message="Create your shop profile before adding products."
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
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage pieces, photos, sizes, colours, and prices.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreateModal}>
          <Plus size={16} /> Add product
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="search-input"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
          />
        </div>
      </div>

      {loading ? (
        <LoadingCard rows={4} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchData} />
      ) : products.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No products yet"
            message="Add your first dress, shirt, or kurta set to showcase your boutique."
            action={
              <button type="button" className="btn btn-gold" onClick={openCreateModal}>
                <Plus size={16} /> Add product
              </button>
            }
          />
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => {
            const primary = product.images?.find((i) => i.is_primary) || product.images?.[0];
            return (
              <article key={product.id} className="product-card" style={{ opacity: product.is_active ? 1 : 0.65 }}>
                <div className="product-media" style={{ background: product.card_bg_hex || "#EFECE6" }}>
                  {primary ? (
                    <img src={primary.image} alt={primary.alt_text || product.name} />
                  ) : (
                    <Shirt size={44} strokeWidth={1.1} color="rgba(22,21,19,0.38)" />
                  )}
                  {!product.is_active && (
                    <span className="pill-badge muted" style={{ position: "absolute", top: 12, right: 12 }}>
                      Hidden
                    </span>
                  )}
                </div>
                <div className="product-body">
                  <div className="product-name">{product.name}</div>
                  <div className="product-meta">
                    <span>{product.category_name}</span>
                    <span className="product-price">{formatINR(product.base_price)}</span>
                  </div>
                  <div className="product-meta">
                    <span>{product.variants?.length || 0} variant(s)</span>
                    <span>{product.total_stock} in stock</span>
                  </div>
                  <div className="product-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        setManageError("");
                        setManageProduct(product);
                      }}
                    >
                      <Layers size={14} /> Variants & photos
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label={`Edit ${product.name}`}
                      onClick={() => openEditModal(product)}
                    >
                      <Pencil size={14} />
                    </button>
                    {product.is_active && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`Archive ${product.name}`}
                        onClick={() => handleArchive(product)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {productModal && (
        <Modal
          title={productModal.mode === "create" ? "Add product" : `Edit ${productModal.product.name}`}
          onClose={() => setProductModal(null)}
        >
          {formError && <div className="error-inline">{formError}</div>}
          <form onSubmit={handleSaveProduct}>
            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label" htmlFor="p-name">
                  Product name
                </label>
                <input
                  id="p-name"
                  className="input"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="p-cat">
                  Category
                </label>
                <select
                  id="p-cat"
                  className="select"
                  required
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="p-price">
                  Base price (₹)
                </label>
                <input
                  id="p-price"
                  type="number"
                  min="1"
                  step="0.01"
                  className="input"
                  required
                  value={productForm.base_price}
                  onChange={(e) => setProductForm({ ...productForm, base_price: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="p-bg">
                  Card tint (hex)
                </label>
                <input
                  id="p-bg"
                  type="color"
                  className="input"
                  style={{ height: 42, padding: 4 }}
                  value={productForm.card_bg_hex}
                  onChange={(e) => setProductForm({ ...productForm, card_bg_hex: e.target.value })}
                />
              </div>

              <div className="form-field" style={{ justifyContent: "flex-end" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={productForm.is_active}
                    onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })}
                  />
                  <span>Visible to customers</span>
                </label>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="p-desc">
                  Description
                </label>
                <textarea
                  id="p-desc"
                  className="textarea"
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Fabric, fit, care notes..."
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setProductModal(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={saving}>
                {saving ? "Saving..." : productModal.mode === "create" ? "Create product" : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Manage Variants & Photos Modal */}
      {manageProduct && (
        <Modal
          title={`${manageProduct.name} — Variants & Photos`}
          onClose={() => setManageProduct(null)}
          maxWidth={760}
        >
          {manageError && <div className="error-inline">{manageError}</div>}

          {/* Photos section */}
          <div className="card" style={{ padding: 18, marginBottom: 20 }}>
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 className="serif" style={{ fontSize: 20 }}>
                Photos
              </h3>
              <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                <ImagePlus size={14} /> {uploading ? "Uploading..." : "Upload photo"}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  hidden
                  disabled={uploading}
                  onChange={handleUploadImage}
                />
              </label>
            </div>
            {manageProduct.images?.length === 0 ? (
              <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: 13 }}>
                No photos uploaded yet (JPG, PNG, or WEBP up to 5 MB).
              </p>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {manageProduct.images.map((img) => (
                  <div
                    key={img.id}
                    style={{
                      position: "relative",
                      width: 96,
                      height: 96,
                      borderRadius: 10,
                      overflow: "hidden",
                      border: img.is_primary ? "2px solid var(--color-gold)" : "1px solid var(--color-border)",
                    }}
                  >
                    <img src={img.image} alt={img.alt_text} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <button
                      type="button"
                      onClick={() => handleDeleteImage(img.id)}
                      aria-label="Remove photo"
                      style={{
                        position: "absolute",
                        top: 4,
                        right: 4,
                        background: "rgba(22,21,19,0.75)",
                        color: "#fff",
                        border: "none",
                        borderRadius: "50%",
                        width: 22,
                        height: 22,
                        fontSize: 12,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Existing variants */}
          <div className="card" style={{ padding: 18, marginBottom: 20 }}>
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 12 }}>
              Sizes & Colours
            </h3>
            {manageProduct.variants?.length === 0 ? (
              <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: 13 }}>
                No variants yet. Add at least one size and colour below.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="data-table" style={{ minWidth: 440 }}>
                  <thead>
                    <tr>
                      <th>Size</th>
                      <th>Colour</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Active</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {manageProduct.variants.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <strong>{v.size}</strong>
                        </td>
                        <td>
                          <span className="color-swatch" style={{ background: v.colour_hex || "#ccc" }} />
                          {v.colour}
                        </td>
                        <td className="money">{formatINR(v.effective_price)}</td>
                        <td>{v.stock_qty}</td>
                        <td>
                          <input
                            type="checkbox"
                            checked={v.is_active}
                            onChange={() => handleToggleVariant(v)}
                            aria-label={`Toggle ${v.size} ${v.colour}`}
                          />
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveVariant(v)}
                            aria-label={`Deactivate ${v.size} ${v.colour}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Add new variant form */}
          <form onSubmit={handleAddVariant} className="card" style={{ padding: 18 }}>
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 12 }}>
              Add variant
            </h3>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="v-size">
                  Size (e.g. S, M, L, XL)
                </label>
                <input
                  id="v-size"
                  className="input"
                  required
                  value={variantForm.size}
                  onChange={(e) => setVariantForm({ ...variantForm, size: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="v-colour">
                  Colour name
                </label>
                <input
                  id="v-colour"
                  className="input"
                  required
                  placeholder="e.g. Burgundy"
                  value={variantForm.colour}
                  onChange={(e) => setVariantForm({ ...variantForm, colour: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="v-hex">
                  Swatch hex
                </label>
                <input
                  id="v-hex"
                  type="color"
                  className="input"
                  style={{ height: 42, padding: 4 }}
                  value={variantForm.colour_hex}
                  onChange={(e) => setVariantForm({ ...variantForm, colour_hex: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="v-stock">
                  Stock quantity
                </label>
                <input
                  id="v-stock"
                  type="number"
                  min="0"
                  className="input"
                  required
                  value={variantForm.stock_qty}
                  onChange={(e) => setVariantForm({ ...variantForm, stock_qty: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label" htmlFor="v-price">
                  Price override (optional ₹)
                </label>
                <input
                  id="v-price"
                  type="number"
                  min="1"
                  step="0.01"
                  className="input"
                  placeholder="Leave blank to use base price"
                  value={variantForm.price_override}
                  onChange={(e) => setVariantForm({ ...variantForm, price_override: e.target.value })}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-gold">
                <Plus size={15} /> Add variant
              </button>
            </div>
          </form>
        </Modal>
      )}

      <Toast toast={toast} />
    </>
  );
}
