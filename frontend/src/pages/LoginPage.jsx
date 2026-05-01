import { useNavigate, Navigate, Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#fcf8fa", fontFamily: "'Inter', sans-serif" }}>
      {/* Top nav */}
      <nav style={{
        background: "rgba(252,248,250,0.9)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid #c6c6cd",
        height: 60,
        display: "flex",
        alignItems: "center",
        padding: "0 32px",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}>
        <Link to="/" style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          textDecoration: "none",
          color: "#1b1b1d",
          fontWeight: 800,
          fontSize: 17,
          letterSpacing: "-0.03em",
        }}>
          <div style={{
            width: 28, height: 28,
            background: "#000",
            borderRadius: 6,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#fff", fontVariationSettings: "'FILL' 1" }}>
              work
            </span>
          </div>
          HRing
        </Link>
      </nav>

      {/* Centered card */}
      <div style={{
        minHeight: "calc(100vh - 60px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}>
        <div style={{ width: "100%", maxWidth: 420 }}>
          {/* Logo + heading */}
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{
              width: 52, height: 52,
              background: "#000",
              borderRadius: 14,
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 14px",
              boxShadow: "0 4px 14px rgba(0,0,0,0.15)",
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 26, color: "#fff", fontVariationSettings: "'FILL' 1" }}>
                business_center
              </span>
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.03em", color: "#1b1b1d", margin: 0 }}>
              Welcome back
            </h1>
            <p style={{ fontSize: 14, color: "#45464d", marginTop: 6 }}>
              Sign in to your HRing recruiter portal
            </p>
          </div>

          {/* Card */}
          <div style={{
            background: "#fff",
            border: "1px solid #c6c6cd",
            borderRadius: 12,
            padding: 32,
            boxShadow: "0 4px 24px -4px rgba(0,0,0,0.1)",
          }}>
            {error && (
              <div style={{
                marginBottom: 20,
                padding: "10px 14px",
                borderRadius: 8,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 14,
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label htmlFor="email" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1b1b1d", marginBottom: 6 }}>
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: "1px solid #c6c6cd",
                    borderRadius: 6,
                    fontSize: 14,
                    color: "#1b1b1d",
                    background: "#fcf8fa",
                    outline: "none",
                    boxSizing: "border-box",
                    transition: "border-color 0.15s, box-shadow 0.15s",
                  }}
                  onFocus={(e) => { e.target.style.borderColor = "#4b41e1"; e.target.style.boxShadow = "0 0 0 3px rgba(75,65,225,0.12)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "#c6c6cd"; e.target.style.boxShadow = "none"; }}
                />
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <label htmlFor="password" style={{ fontSize: 13, fontWeight: 600, color: "#1b1b1d" }}>
                    Password
                  </label>
                  <a href="#" style={{ fontSize: 13, color: "#4b41e1", textDecoration: "none", fontWeight: 500 }}>
                    Forgot password?
                  </a>
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: "1px solid #c6c6cd",
                    borderRadius: 6,
                    fontSize: 14,
                    color: "#1b1b1d",
                    background: "#fcf8fa",
                    outline: "none",
                    boxSizing: "border-box",
                    transition: "border-color 0.15s, box-shadow 0.15s",
                  }}
                  onFocus={(e) => { e.target.style.borderColor = "#4b41e1"; e.target.style.boxShadow = "0 0 0 3px rgba(75,65,225,0.12)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "#c6c6cd"; e.target.style.boxShadow = "none"; }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "11px",
                  background: loading ? "#a5a0f0" : "#4b41e1",
                  color: "#fff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                  letterSpacing: "0.01em",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => { if (!loading) e.target.style.background = "#3d35c9"; }}
                onMouseLeave={(e) => { if (!loading) e.target.style.background = "#4b41e1"; }}
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>

          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#76777d" }}>
            No account?{" "}
            <a href="#" style={{ color: "#4b41e1", textDecoration: "none", fontWeight: 500 }}>
              Contact your administrator
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
