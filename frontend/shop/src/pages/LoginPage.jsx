import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../utils/format";

const BRAND_NAME = import.meta.env.VITE_BRAND_NAME || "Your Brand";

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      if (mode === "login") {
        await login(email.trim(), password);
        navigate("/");
      } else {
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        navigate("/settings");
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to sign in. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="serif" style={{ fontSize: 28 }}>
          {BRAND_NAME}
        </div>
        <div>
          <div className="auth-eyebrow">Shop Owner Studio</div>
          <h1 className="auth-headline">Run your boutique from one calm desk.</h1>
          <p style={{ color: "var(--color-text-sidebar)", maxWidth: 380, marginTop: 18 }}>
            Manage pieces, sizes, colours, and pickup reservations for shoppers right in your neighbourhood.
          </p>
        </div>
        <div style={{ fontSize: 12, color: "var(--color-text-sidebar)" }}>
          Verified boutiques only · Pay-at-pickup v1
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Register shop
            </button>
          </div>

          <h2 className="serif" style={{ fontSize: 28, marginBottom: 18 }}>
            {mode === "login" ? "Welcome back" : "Open your dashboard"}
          </h2>

          {error && <div className="error-inline">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "register" && (
              <>
                <div className="form-field">
                  <label className="form-label" htmlFor="auth-name">
                    Owner full name
                  </label>
                  <input
                    id="auth-name"
                    className="input"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="auth-phone">
                    Phone (optional)
                  </label>
                  <input
                    id="auth-phone"
                    className="input"
                    placeholder="+919876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-field">
              <label className="form-label" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                className="input"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="boutique.a@example.com"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                className="input"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "register" ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-gold" style={{ marginTop: 8, padding: "12px 18px" }} disabled={submitting}>
              {submitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          {mode === "login" && (
            <p style={{ margin: "18px 0 0", fontSize: 12, color: "var(--color-text-muted)", textAlign: "center" }}>
              Demo: <strong>boutique.a@example.com</strong> / <strong>ShopOwner123!</strong>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
