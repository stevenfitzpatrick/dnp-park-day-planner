import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { localApi } from "./local-api.ts";
import { savedApp } from "./service-worker/plugin.ts";

/**
 * Production builds only run our own scripts and only talk to our own origin, Open-Meteo and
 * ThemeParks.wiki. The dev server is exempt because hot reload needs inline scripts. UI SDK
 * injects a small stylesheet, which is why styles (not scripts) allow 'unsafe-inline'.
 */
const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "manifest-src 'self'",
  "connect-src 'self' https://api.open-meteo.com https://api.themeparks.wiki",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const csp: Plugin = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: { "http-equiv": "Content-Security-Policy", content: contentSecurityPolicy },
      injectTo: "head-prepend",
    },
  ],
};

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [react(), tailwindcss(), csp, savedApp(), localApi()],
  define: { "import.meta.env.VERCEL_ENV": JSON.stringify(process.env.VERCEL_ENV ?? "") },
  server: { port: 5173, strictPort: true },
  preview: { proxy: { "/api": "http://127.0.0.1:4174" } },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: "src/test/setup.ts",
  },
});
