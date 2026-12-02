import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    manifest: true,
    rollupOptions: {
      input: { app: "index.html", analytics: "src/analytics-entry.js" },
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("@vercel/analytics")) return "analytics-sdk";
            if (id.includes("@supabase")) return "supabase";
            if (id.includes("dompurify")) return "sanitizer";
            return "vendor";
          }
        },
      },
    },
  },
});
