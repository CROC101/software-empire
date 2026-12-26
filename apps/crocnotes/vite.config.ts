/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { ABOUT, NAME } from "./src/lib/name.ts";

/** Build-only CSP: the dev server needs inline scripts for HMR, the production bundle doesn't. */
function contentSecurityPolicy(hubUrl: string, supabaseUrl?: string): Plugin {
  // sync and shared rooms: REST + Realtime. Empty when the build has no Supabase
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    // the hub serves the subsystem logos shown in HubSwitcher; blob: is the page on its way to PNG
    `img-src 'self' data: blob: ${new URL(hubUrl).origin}`,
    // blob: is a video the person picked for a card
    "media-src 'self' blob:",
    `connect-src 'self'${supabase && ` ${supabase} ${supabase.replace(/^http/, "ws")}`}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  return {
    name: "empire-csp",
    apply: "build",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: policy },
        injectTo: "head-prepend",
      },
    ],
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "VITE_");

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "app-name",
        transformIndexHtml: (html) => html.replaceAll("%NAME%", NAME).replaceAll("%ABOUT%", ABOUT),
      },
      contentSecurityPolicy(env.VITE_HUB_URL ?? "http://localhost:3000", env.VITE_SUPABASE_URL),
    ],
    // in development the Worker is not running: the same pass-through for font files
    server: {
      proxy: {
        "/f0nt-file": {
          target: "https://www.f0nt.com",
          changeOrigin: true,
          rewrite: (path: string) => path.replace("/f0nt-file", "/wp-content/files"),
        },
      },
    },
    resolve: { alias: { "@": `${import.meta.dirname}/src` } },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test-setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      restoreMocks: true,
      pool: "threads",
      maxWorkers: "50%",
      env: {
        VITE_SITE_URL: "http://localhost:3012",
        VITE_HUB_URL: "http://localhost:3000",
      },
    },
  };
});
