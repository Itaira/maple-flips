import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained index.html, because flipbot/web.py only serves "/" plus /api/* and /icons/*.
// Dev: /api and /icons go to the fixture server (python3 design/fixture_server.py 8799), so no API requests are spent.
const target = process.env.FIXTURES ?? "http://127.0.0.1:8799";
export default defineConfig({
  plugins: [viteSingleFile()],
  server: { port: Number(process.env.PORT ?? 5173), strictPort: true, proxy: { "/api": target, "/icons": target } },
  preview: { port: Number(process.env.PORT ?? 4173), strictPort: true, proxy: { "/api": target, "/icons": target } },
  build: { target: "es2022", assetsInlineLimit: 100_000_000 },
});
