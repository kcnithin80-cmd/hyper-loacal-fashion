const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "₹0";
  return inrFormatter.format(num);
}

export function formatDistance(km) {
  if (km === null || km === undefined) return null;
  const num = Number(km);
  if (Number.isNaN(num)) return null;
  return `${num.toFixed(1)} km`;
}

export function formatDateTime(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
    const key = Object.keys(data.errors)[0];
    const val = data.errors[key];
    if (Array.isArray(val) && val.length > 0) return `${key}: ${val[0]}`;
    if (typeof val === "string") return `${key}: ${val}`;
  }
  if (data.message) return data.message;
  if (data.detail) return data.detail;
  return fallback;
}
