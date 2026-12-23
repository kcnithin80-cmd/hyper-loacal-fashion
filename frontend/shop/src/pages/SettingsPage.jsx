import { useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { createOwnerShopApi, updateOwnerShopApi } from "../api/shopApi";
import { Toast } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../utils/format";

const DEFAULT_FORM = {
  name: "",
  description: "",
  address: "",
  landmark: "",
  phone: "",
  latitude: "12.9719",
  longitude: "77.6412",
  low_stock_threshold: "3",
  hours_mon_sat: "10:30-20:30",
  hours_sun: "11:00-19:00",
  is_active: true,
};

export default function SettingsPage() {
  const { shop, setShop } = useAuth();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (shop) {
      setForm({
        name: shop.name || "",
        description: shop.description || "",
        address: shop.address || "",
        landmark: shop.landmark || "",
        phone: shop.phone || "",
        latitude: String(shop.latitude ?? "12.9719"),
        longitude: String(shop.longitude ?? "77.6412"),
        low_stock_threshold: String(shop.low_stock_threshold ?? 3),
        hours_mon_sat: shop.opening_hours?.mon_sat || "10:30-20:30",
        hours_sun: shop.opening_hours?.sun || "11:00-19:00",
        is_active: Boolean(shop.is_active),
      });
    }
  }, [shop]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      address: form.address.trim(),
      landmark: form.landmark.trim(),
      phone: form.phone.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      low_stock_threshold: Number(form.low_stock_threshold),
      opening_hours: {
        mon_sat: form.hours_mon_sat.trim(),
        sun: form.hours_sun.trim(),
      },
      is_active: form.is_active,
    };

    try {
      const saved = shop ? await updateOwnerShopApi(payload) : await createOwnerShopApi(payload);
      setShop(saved);
      showToast(shop ? "Shop settings saved." : "Shop created! Waiting for admin verification.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{shop ? "Settings" : "Create your shop"}</h1>
          <p className="page-subtitle">
            {shop
              ? "Manage your pickup address, location coordinates, and stock alerts."
              : "Register your boutique so admins can verify it and shoppers can discover you."}
          </p>
        </div>
        {shop && (
          <span className={`pill-badge ${shop.is_verified ? "success" : ""}`}>
            {shop.is_verified ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
            {shop.is_verified ? "Verified shop" : "Pending verification"}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="card">
        {error && <div className="error-inline">{error}</div>}

        <div className="form-grid">
          <div className="form-field full">
            <label className="form-label" htmlFor="s-name">
              Boutique name
            </label>
            <input
              id="s-name"
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="s-desc">
              Description
            </label>
            <textarea
              id="s-desc"
              className="textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="s-address">
              Pickup address
            </label>
            <input
              id="s-address"
              className="input"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-landmark">
              Landmark
            </label>
            <input
              id="s-landmark"
              className="input"
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-phone">
              Contact phone
            </label>
            <input
              id="s-phone"
              className="input"
              required
              placeholder="+919876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-lat">
              Latitude (for nearby discovery)
            </label>
            <input
              id="s-lat"
              type="number"
              step="any"
              className="input"
              required
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-lng">
              Longitude (for nearby discovery)
            </label>
            <input
              id="s-lng"
              type="number"
              step="any"
              className="input"
              required
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-mon">
              Hours (Mon–Sat)
            </label>
            <input
              id="s-mon"
              className="input"
              value={form.hours_mon_sat}
              onChange={(e) => setForm({ ...form, hours_mon_sat: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-sun">
              Hours (Sun)
            </label>
            <input
              id="s-sun"
              className="input"
              value={form.hours_sun}
              onChange={(e) => setForm({ ...form, hours_sun: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="s-low">
              Low stock alert threshold
            </label>
            <input
              id="s-low"
              type="number"
              min="0"
              max="100"
              className="input"
              required
              value={form.low_stock_threshold}
              onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
            />
          </div>

          <div className="form-field" style={{ justifyContent: "flex-end" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              <span>Accepting pickup orders (shop open)</span>
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-gold" disabled={saving}>
            {saving ? "Saving..." : shop ? "Save changes" : "Create shop"}
          </button>
        </div>
      </form>

      <Toast toast={toast} />
    </>
  );
}
