import { useNavigate, Navigate } from "react-router-dom";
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
    <div className="bg-background text-on-background min-h-screen flex items-center justify-center p-md">
      <main className="w-full max-w-[400px]">
        <div className="flex flex-col items-center justify-center mb-xl">
          <div className="h-12 w-12 bg-primary rounded-xl flex items-center justify-center shadow-sm mb-sm">
            <span
              className="material-symbols-outlined text-on-primary text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              business_center
            </span>
          </div>
          <h1 className="font-h1 text-h1 text-primary tracking-tighter">HRing</h1>
          <p className="font-body-base text-body-base text-on-surface-variant mt-xs">
            Recruiter Portal
          </p>
        </div>

        <div className="bg-surface-container-lowest rounded-xl shadow-[0_10px_15px_-3px_rgb(0,0,0,0.1)] border border-outline-variant p-xl">
          {error && (
            <div className="mb-lg px-md py-sm rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-lg">
            <div>
              <label
                className="block font-label-md text-label-md text-on-surface mb-sm"
                htmlFor="email"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-sm flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline text-lg">mail</span>
                </div>
                <input
                  className="block w-full pl-xl pr-sm py-sm font-body-base text-body-base bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface shadow-[inset_0_2px_4px_0_rgb(0,0,0,0.05)] focus:ring-2 focus:ring-secondary focus:border-secondary transition-all"
                  id="email"
                  name="email"
                  placeholder="you@company.com"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-sm">
                <label
                  className="block font-label-md text-label-md text-on-surface"
                  htmlFor="password"
                >
                  Password
                </label>
                <a
                  className="font-label-md text-label-md text-secondary hover:text-secondary-container transition-colors"
                  href="#"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-sm flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline text-lg">lock</span>
                </div>
                <input
                  className="block w-full pl-xl pr-sm py-sm font-body-base text-body-base bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface shadow-[inset_0_2px_4px_0_rgb(0,0,0,0.05)] focus:ring-2 focus:ring-secondary focus:border-secondary transition-all"
                  id="password"
                  name="password"
                  placeholder="••••••••"
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                className="h-4 w-4 text-secondary focus:ring-secondary border-outline-variant rounded"
                id="remember-me"
                name="remember-me"
                type="checkbox"
              />
              <label
                className="ml-sm block font-body-sm text-body-sm text-on-surface-variant"
                htmlFor="remember-me"
              >
                Remember me for 30 days
              </label>
            </div>

            <button
              className="w-full flex justify-center py-sm px-md border border-transparent rounded-lg shadow-sm font-label-md text-label-md text-on-secondary bg-secondary hover:bg-secondary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
        </div>

        <p className="mt-lg text-center font-body-sm text-body-sm text-on-surface-variant">
          No account? Contact your administrator.
        </p>
      </main>
    </div>
  );
}
