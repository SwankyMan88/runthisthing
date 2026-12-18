import react from "@vitejs/plugin-react";
import { existsSync, readdirSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// /me opens me.html and / opens index.html, same as the live site. The ones with made-up data come from tests/
const names: Plugin = {
  name: "names",
  configureServer: server => void server.middlewares.use((req, _res, next) => {
    const [, name, query = ""] = /^\/([a-z]*)(\?.*)?$/.exec(req.url ?? "") ?? [];
    const page = name === "" ? "index" : name, folder = page && ["pages", "tests"].find(f => existsSync(`${f}/${page}.html`));
    if (folder) req.url = `/${folder}/${page}.html${query}`;
    next();
  }),
};

export default defineConfig(({ command }) => command === "build" ? {
  root: "pages",
  publicDir: "../public",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true, rolldownOptions: { input: readdirSync("pages").map(f => "pages/" + f) } },
} : {
  plugins: [react(), names],
  server: { open: true, proxy: { "/api": "http://localhost:8787" } }, // needs npm run server too
});
