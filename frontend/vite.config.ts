import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The repo keeps a single .env at the project root (shared with the backend),
  // so point Vite there instead of the default /frontend cwd.
  envDir: path.resolve(__dirname, ".."),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      // INTERNAL_API_URL: hring-backend:8000 in Docker, localhost:8000 for local dev
      "/api": {
        target: process.env.INTERNAL_API_URL || "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
