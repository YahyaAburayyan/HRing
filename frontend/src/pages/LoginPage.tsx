import { useNavigate, Navigate, Link } from "react-router-dom";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Login failed. Please try again.";
      setError(msg);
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
                  }}
                />
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <label htmlFor="password" style={{ fontSize: 13, fontWeight: 600, color: "#1b1b1d" }}>
                    Password
                  </label>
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
                  }}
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
                }}
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>

          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#76777d" }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ color: "#4b41e1", textDecoration: "none", fontWeight: 500 }}>
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
