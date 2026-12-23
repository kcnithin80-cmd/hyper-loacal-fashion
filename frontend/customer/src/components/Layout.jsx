import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut, Menu, ShoppingBag, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const BRAND_NAME = import.meta.env.VITE_BRAND_NAME || "Your Brand";

export default function Layout() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <div>
      <header className="site-header">
        <div className="container header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <Link to="/" className="brand-link" onClick={() => setMenuOpen(false)}>
              <span className="brand-eyebrow">{BRAND_NAME}</span>
            </Link>
          </div>

          <nav className={`header-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
            <NavLink to="/" end className="header-link" onClick={() => setMenuOpen(false)}>
              Explore
            </NavLink>
            <NavLink to="/shops" className="header-link" onClick={() => setMenuOpen(false)}>
              Shops
            </NavLink>
            {user && (
              <>
                <NavLink to="/orders" className="header-link" onClick={() => setMenuOpen(false)}>
                  Orders
                </NavLink>
                <NavLink to="/support" className="header-link" onClick={() => setMenuOpen(false)}>
                  Support
                </NavLink>
              </>
            )}
          </nav>

          <div className="header-actions">
            <Link to="/cart" className="icon-btn" aria-label={`Shopping bag (${cart.total_items} items)`}>
              <ShoppingBag size={18} strokeWidth={1.6} />
              {cart.total_items > 0 && <span className="bag-badge">{cart.total_items}</span>}
            </Link>

            {user ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
                title={`Signed in as ${user.email}`}
              >
                <LogOut size={14} /> Sign out
              </button>
            ) : (
              <Link to="/auth" className="btn btn-primary btn-sm">
                <User size={14} /> Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          {BRAND_NAME} · Verified local boutiques · Reserve online, try &amp; pay in store
        </div>
      </footer>
    </div>
  );
}
