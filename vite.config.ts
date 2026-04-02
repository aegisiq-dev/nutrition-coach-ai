import { defineConfig } from "vite";
import path from "path";

export default defineConfig({
  root: "frontend",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  build: {
    outDir: path.resolve(__dirname, "dist"),
  },
});
