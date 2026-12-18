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
          // Keep locale JSON split by locale + file so meals don't pull pages.
          const localeJson = id.match(
            /[/\\]locales[/\\]([a-z]{2})[/\\]([^/\\]+)\.json$/,
          );
          if (localeJson) return `locale-${localeJson[1]}-${localeJson[2]}`;
          const mealPart = id.match(
            /[/\\]meal-parts[/\\](meta|part-\d+)\.json$/,
          );
          if (mealPart) {
            const loc =
              id.match(/[/\\]locales[/\\]([a-z]{2})[/\\]/)?.[1] || "en";
            return `meals-${loc}-${mealPart[1]}`;
          }
          if (
            /recipe-details\.json$/.test(id) &&
            !/[/\\]locales[/\\]/.test(id)
          ) {
            return "recipe-details-en";
          }
        },
      },
    },
  },
});
