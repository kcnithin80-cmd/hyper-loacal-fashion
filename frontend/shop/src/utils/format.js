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

export function formatDateTime(isoString) {
  if (!isoString) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
    const firstKey = Object.keys(data.errors)[0];
    const firstVal = data.errors[firstKey];
    if (Array.isArray(firstVal) && firstVal.length > 0) {
      return `${firstKey}: ${firstVal[0]}`;
    }
    if (typeof firstVal === "string") {
      return `${firstKey}: ${firstVal}`;
    }
  }
  if (data.message) return data.message;
  if (data.detail) return data.detail;
  return fallback;
}
