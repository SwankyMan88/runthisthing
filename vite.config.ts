import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  publicDir: false, // the test pages link to public/ themselves
  server: { open: "/tests/code.html", proxy: { "/api": "http://localhost:8787" } }, // needs npm run server too,
});
