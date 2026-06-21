import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    // Monaco is intentionally isolated behind the workspace's lazy boundary.
    chunkSizeWarningLimit: 7500
  },
  server: {
    port: 5173,
    strictPort: false
  }
});
