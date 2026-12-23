import api from "./client";

// Auth
export const loginApi = (payload) => api.post("/auth/login/", payload).then((r) => r.data);
export const registerApi = (payload) => api.post("/auth/register/", payload).then((r) => r.data);
export const logoutApi = (refresh) => api.post("/auth/logout/", { refresh }).then((r) => r.data);
export const getMeApi = () => api.get("/auth/me/").then((r) => r.data);

// Categories (public)
export const getCategoriesApi = () => api.get("/categories/").then((r) => r.data);

// Shop profile & dashboard
export const getOwnerShopApi = () => api.get("/owner/shop/").then((r) => r.data);
export const createOwnerShopApi = (payload) => api.post("/owner/shop/", payload).then((r) => r.data);
export const updateOwnerShopApi = (payload) => api.patch("/owner/shop/", payload).then((r) => r.data);
export const getDashboardApi = () => api.get("/owner/dashboard/").then((r) => r.data);

// Orders
export const getOwnerOrdersApi = (params = {}) =>
  api.get("/owner/orders/", { params }).then((r) => r.data);
export const acceptOrderApi = (id, note = "") =>
  api.post(`/owner/orders/${id}/accept/`, { note }).then((r) => r.data);
export const rejectOrderApi = (id, note = "") =>
  api.post(`/owner/orders/${id}/reject/`, { note }).then((r) => r.data);
export const readyOrderApi = (id, note = "") =>
  api.post(`/owner/orders/${id}/ready/`, { note }).then((r) => r.data);
export const collectOrderApi = (id, payload = {}) =>
  api.post(`/owner/orders/${id}/collect/`, payload).then((r) => r.data);

// Products
export const getOwnerProductsApi = (params = {}) =>
  api.get("/owner/products/", { params }).then((r) => r.data);
export const createProductApi = (payload) =>
  api.post("/owner/products/", payload).then((r) => r.data);
export const updateProductApi = (id, payload) =>
  api.patch(`/owner/products/${id}/`, payload).then((r) => r.data);
export const archiveProductApi = (id) =>
  api.delete(`/owner/products/${id}/`).then((r) => r.data);

// Product Images
export const uploadProductImageApi = (productId, formData) =>
  api
    .post(`/owner/products/${productId}/images/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
export const deleteProductImageApi = (productId, imageId) =>
  api.delete(`/owner/products/${productId}/images/${imageId}/`).then((r) => r.data);

// Variants & Stock
export const createVariantApi = (productId, payload) =>
  api.post(`/owner/products/${productId}/variants/`, payload).then((r) => r.data);
export const updateVariantApi = (variantId, payload) =>
  api.patch(`/owner/variants/${variantId}/`, payload).then((r) => r.data);
export const deleteVariantApi = (variantId) =>
  api.delete(`/owner/variants/${variantId}/`).then((r) => r.data);
export const getOwnerStockApi = (params = {}) =>
  api.get("/owner/stock/", { params }).then((r) => r.data);
