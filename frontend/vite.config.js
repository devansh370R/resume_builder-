import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";          // ← add this import

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),   // ← add this block
    },
  },
  server: {
    port: 5173,
  },
});
