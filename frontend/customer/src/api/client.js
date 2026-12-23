import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8001/api/v1";

const TOKEN_KEYS = {
  access: "customer_access_token",
  refresh: "customer_refresh_token",
};

export function getTokens() {
  return {
    access: localStorage.getItem(TOKEN_KEYS.access),
    refresh: localStorage.getItem(TOKEN_KEYS.refresh),
  };
}

export function setTokens(access, refresh) {
  if (access) localStorage.setItem(TOKEN_KEYS.access, access);
  if (refresh) localStorage.setItem(TOKEN_KEYS.refresh, refresh);
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEYS.access);
  localStorage.removeItem(TOKEN_KEYS.refresh);
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const { access } = getTokens();
  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall =
      original?.url?.includes("/auth/login/") ||
      original?.url?.includes("/auth/register/") ||
      original?.url?.includes("/auth/token/refresh/");

    if (error.response?.status === 401 && !original?._retry && !isAuthCall) {
      original._retry = true;
      const { refresh } = getTokens();
      if (!refresh) {
        clearTokens();
        window.dispatchEvent(new Event("customer:auth-expired"));
        return Promise.reject(error);
      }
      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
          .then((res) => {
            setTokens(res.data.access, res.data.refresh || refresh);
            return res.data.access;
          })
          .catch((refreshErr) => {
            clearTokens();
            window.dispatchEvent(new Event("customer:auth-expired"));
            throw refreshErr;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      try {
        const newAccess = await refreshPromise;
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
