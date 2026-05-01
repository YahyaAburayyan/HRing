import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      // INTERNAL_API_URL: Docker service name (hring-backend:8000) or localhost for local dev
      "/api": {
        target: process.env.INTERNAL_API_URL || "http://localhost:8000",
        changeOrigin: true,
      },
      // supabase-js sends {VITE_SUPABASE_URL}/auth/v1/* from the browser → Vite proxies to GoTrue
      // INTERNAL_AUTH_URL: Docker service name (hring-supabase-auth:9999) or localhost for local dev
      "/auth/v1": {
        target: process.env.INTERNAL_AUTH_URL || "http://localhost:54324",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/auth\/v1/, ""),
      },
    },
  },
});
