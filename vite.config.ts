import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    port: 5173,
    host: true, // escuta em 0.0.0.0 para aceitar conexões do navegador fora do Cursor
  },
});
