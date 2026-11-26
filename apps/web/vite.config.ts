import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

if (process.env.NODE_ENV === "production" && !loadEnv("production", import.meta.dirname).VITE_CONTACT_EMAIL)
  console.warn("VITE_CONTACT_EMAIL is not set. The privacy policy and terms need a real contact address before publishing.");

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "FraudGuard AI",
        short_name: "FraudGuard",
        description: "Check messages, links, payments, media and profiles for fraud signs.",
        theme_color: "#0a111e",
        background_color: "#0a111e",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        share_target: {
          action: "/share",
          method: "GET",
          params: { title: "title", text: "text", url: "url" },
        },
      },
      workbox: {
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        runtimeCaching: [{ urlPattern: ({ url }) => url.pathname.startsWith("/api/"), handler: "NetworkOnly" }],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: { "/api": { target: process.env.FG_API ?? "http://localhost:4000", changeOrigin: false } },
  },
  build: { target: "es2022", sourcemap: false },
});
