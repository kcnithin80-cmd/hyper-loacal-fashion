import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { clearTokens, getTokens, setTokens } from "../api/client";
import { getMeApi, loginApi, logoutApi, registerApi } from "../api/customerApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const bootstrap = useCallback(async () => {
    const { access } = getTokens();
    if (!access) {
      setLoading(false);
      return;
    }
    try {
      const me = await getMeApi();
      if (me.role !== "CUSTOMER") {
        clearTokens();
        setUser(null);
      } else {
        setUser(me);
      }
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
    const onExpired = () => setUser(null);
    window.addEventListener("customer:auth-expired", onExpired);
    return () => window.removeEventListener("customer:auth-expired", onExpired);
  }, [bootstrap]);

  const login = async (email, password) => {
    const data = await loginApi({ email, password });
    if (data.user.role !== "CUSTOMER") {
      throw new Error("Please sign in with a customer account to shop and reserve items.");
    }
    setTokens(data.access, data.refresh);
    setUser(data.user);
    return data.user;
  };

  const register = async ({ full_name, email, phone, password }) => {
    const data = await registerApi({
      full_name,
      email,
      phone: phone || null,
      password,
      role: "CUSTOMER",
    });
    setTokens(data.access, data.refresh);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    const { refresh } = getTokens();
    if (refresh) {
      try {
        await logoutApi(refresh);
      } catch {
        // Clear locally regardless
      }
    }
    clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
