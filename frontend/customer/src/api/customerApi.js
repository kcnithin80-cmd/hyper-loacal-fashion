import api from "./client";

// Auth
export const loginApi = (payload) => api.post("/auth/login/", payload).then((r) => r.data);
export const registerApi = (payload) => api.post("/auth/register/", payload).then((r) => r.data);
export const logoutApi = (refresh) => api.post("/auth/logout/", { refresh }).then((r) => r.data);
export const getMeApi = () => api.get("/auth/me/").then((r) => r.data);

// Discovery (public, verified shops only)
export const getCategoriesApi = () => api.get("/categories/").then((r) => r.data);
export const getShopsApi = (params = {}) => api.get("/shops/", { params }).then((r) => r.data);
export const getShopDetailApi = (id, params = {}) =>
  api.get(`/shops/${id}/`, { params }).then((r) => r.data);
export const getProductsApi = (params = {}) => api.get("/products/", { params }).then((r) => r.data);
export const getProductDetailApi = (id, params = {}) =>
  api.get(`/products/${id}/`, { params }).then((r) => r.data);

// Cart
export const getCartApi = () => api.get("/cart/").then((r) => r.data);
export const addToCartApi = (variant_id, quantity = 1) =>
  api.post("/cart/items/", { variant_id, quantity }).then((r) => r.data);
export const updateCartItemApi = (itemId, quantity) =>
  api.patch(`/cart/items/${itemId}/`, { quantity }).then((r) => r.data);
export const removeCartItemApi = (itemId) =>
  api.delete(`/cart/items/${itemId}/`).then((r) => r.data);

// Orders
export const checkoutApi = (customer_note = "") =>
  api.post("/orders/checkout/", { customer_note }).then((r) => r.data);
export const reserveItemApi = (variant_id, quantity = 1, customer_note = "") =>
  api.post("/orders/reserve/", { variant_id, quantity, customer_note }).then((r) => r.data);
export const getOrdersApi = (params = {}) => api.get("/orders/", { params }).then((r) => r.data);
export const getOrderDetailApi = (id) => api.get(`/orders/${id}/`).then((r) => r.data);
export const cancelOrderApi = (id, note = "") =>
  api.post(`/orders/${id}/cancel/`, { note }).then((r) => r.data);

// Complaints
export const getComplaintsApi = () => api.get("/complaints/").then((r) => r.data);
export const createComplaintApi = (payload) =>
  api.post("/complaints/", payload).then((r) => r.data);
