import { defineConfig } from "vite";
const proxy = { "/api": "http://127.0.0.1:5000" };
export default defineConfig({
  server: { proxy, port: 5173 },
  preview: { proxy },
});
