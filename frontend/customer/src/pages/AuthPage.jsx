import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../utils/format";

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || "/";

  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to sign in. Please check your credentials."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="auth-wrap card">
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
            Create account
          </button>
        </div>

        <h1 className="serif" style={{ fontSize: 32, marginBottom: 18 }}>
          {mode === "login" ? "Welcome back" : "Join the neighbourhood"}
        </h1>

        {error && <div className="error-inline">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {mode === "register" && (
            <>
              <div className="form-field">
                <label className="form-label" htmlFor="cust-name">
                  Full name
                </label>
                <input
                  id="cust-name"
                  className="input"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="cust-phone">
                  Phone (optional)
                </label>
                <input
                  id="cust-phone"
                  className="input"
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="cust-email">
              Email
            </label>
            <input
              id="cust-email"
              type="email"
              className="input"
              required
              autoComplete="email"
              placeholder="ananya@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="cust-pass">
              Password
            </label>
            <input
              id="cust-pass"
              type="password"
              className="input"
              required
              minLength={mode === "register" ? 8 : undefined}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-gold" style={{ marginTop: 6, padding: 13 }} disabled={busy}>
            {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        {mode === "login" && (
          <p style={{ margin: "18px 0 0", fontSize: 12, color: "var(--color-text-muted)", textAlign: "center" }}>
            Demo: <strong>ananya@example.com</strong> / <strong>Customer123!</strong>
          </p>
        )}
      </div>
    </div>
  );
}
