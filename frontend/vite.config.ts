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
      // INTERNAL_API_URL: hring-backend:8000 in Docker, localhost:8000 for local dev
      "/api": {
        target: process.env.INTERNAL_API_URL || "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
