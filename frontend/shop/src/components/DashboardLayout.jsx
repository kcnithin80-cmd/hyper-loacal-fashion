import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  Shirt,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const BRAND_NAME = import.meta.env.VITE_BRAND_NAME || "Your Brand";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/orders", label: "Orders", icon: ClipboardList },
  { to: "/products", label: "Products", icon: Shirt },
  { to: "/stock", label: "Stock", icon: Boxes },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout() {
  const { user, shop, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="shell">
      <div className="mobile-topbar">
        <span className="serif" style={{ fontSize: 22 }}>
          {BRAND_NAME}
        </span>
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div
        className={`sidebar-backdrop ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`sidebar ${menuOpen ? "open" : ""}`} aria-label="Dashboard navigation">
        <div className="sidebar-brand">{BRAND_NAME}</div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={17} strokeWidth={1.6} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" title={user?.email}>
            {shop ? shop.name : user?.full_name}
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        {shop && !shop.is_verified && (
          <div className="verify-banner" role="status">
            <ShieldAlert size={18} />
            <span>
              <strong>Pending verification:</strong> Your shop is currently hidden from customers until an admin approves it.
            </span>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
