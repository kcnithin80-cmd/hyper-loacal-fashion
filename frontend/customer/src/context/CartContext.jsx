import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  addToCartApi,
  getCartApi,
  removeCartItemApi,
  updateCartItemApi,
} from "../api/customerApi";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const EMPTY_CART = { total_items: 0, grand_total: "0.00", groups: [] };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoading(true);
    try {
      const data = await getCartApi();
      setCart(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart().catch(() => {});
  }, [refreshCart]);

  const addItem = async (variantId, quantity = 1) => {
    const data = await addToCartApi(variantId, quantity);
    setCart(data);
    return data;
  };

  const updateItem = async (itemId, quantity) => {
    const data = await updateCartItemApi(itemId, quantity);
    setCart(data);
    return data;
  };

  const removeItem = async (itemId) => {
    const data = await removeCartItemApi(itemId);
    setCart(data);
    return data;
  };

  const clearLocalCart = () => setCart(EMPTY_CART);

  return (
    <CartContext.Provider
      value={{ cart, loading, refreshCart, addItem, updateItem, removeItem, clearLocalCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
