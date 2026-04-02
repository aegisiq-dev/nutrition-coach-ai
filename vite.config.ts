import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  root: "frontend",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "dist"),
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "frontend/index.html"),
        login: path.resolve(__dirname, "frontend/login.html"),
        app: path.resolve(__dirname, "frontend/app.html"),
        admin: path.resolve(__dirname, "frontend/admin.html"),
        about: path.resolve(__dirname, "frontend/about.html"),
        contact: path.resolve(__dirname, "frontend/contact.html"),
        pricing: path.resolve(__dirname, "frontend/pricing.html"),
        privacy: path.resolve(__dirname, "frontend/privacy.html"),
        terms: path.resolve(__dirname, "frontend/terms.html"),
        resetPassword: path.resolve(__dirname, "frontend/reset-password.html"),
        unsubscribe: path.resolve(__dirname, "frontend/unsubscribe.html"),
        thankYou: path.resolve(__dirname, "frontend/thank-you.html"),
      },
    },
  },
}));
