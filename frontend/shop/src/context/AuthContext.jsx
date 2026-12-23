import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { clearTokens, getTokens, setTokens } from "../api/client";
import { getMeApi, getOwnerShopApi, loginApi, logoutApi, registerApi } from "../api/shopApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadShop = useCallback(async (currentUser) => {
    if (!currentUser || currentUser.role !== "SHOP_OWNER") {
      setShop(null);
      return null;
    }
    try {
      const data = await getOwnerShopApi();
      setShop(data);
      return data;
    } catch (err) {
      if (err.response?.status === 404) {
        setShop(null);
        return null;
      }
      throw err;
    }
  }, []);

  const bootstrap = useCallback(async () => {
    const { access } = getTokens();
    if (!access) {
      setLoading(false);
      return;
    }
    try {
      const me = await getMeApi();
      if (me.role !== "SHOP_OWNER") {
        clearTokens();
        setUser(null);
        setShop(null);
      } else {
        setUser(me);
        await loadShop(me);
      }
    } catch {
      clearTokens();
      setUser(null);
      setShop(null);
    } finally {
      setLoading(false);
    }
  }, [loadShop]);

  useEffect(() => {
    bootstrap();
    const onExpired = () => {
      setUser(null);
      setShop(null);
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [bootstrap]);

  const login = async (email, password) => {
    const data = await loginApi({ email, password });
    if (data.user.role !== "SHOP_OWNER") {
      throw new Error("This dashboard is for shop owner accounts only. Please use a shop owner login.");
    }
    setTokens(data.access, data.refresh);
    setUser(data.user);
    await loadShop(data.user);
    return data.user;
  };

  const register = async ({ full_name, email, phone, password }) => {
    const data = await registerApi({
      full_name,
      email,
      phone: phone || null,
      password,
      role: "SHOP_OWNER",
    });
    setTokens(data.access, data.refresh);
    setUser(data.user);
    setShop(null);
    return data.user;
  };

  const logout = async () => {
    const { refresh } = getTokens();
    if (refresh) {
      try {
        await logoutApi(refresh);
      } catch {
        // Always clear local session even if token was already expired
      }
    }
    clearTokens();
    setUser(null);
    setShop(null);
  };

  const refreshShop = useCallback(() => loadShop(user), [loadShop, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        shop,
        setShop,
        loading,
        login,
        register,
        logout,
        refreshShop,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
