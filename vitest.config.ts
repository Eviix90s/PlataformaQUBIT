import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  // Con los archivos en paralelo, las pruebas de teclado en jsdom tardan 3.5–4.6 s; el límite de 5 s por defecto las cortaba de vez en cuando.
  test: { environment: "jsdom", setupFiles: ["./tests/setup.ts"], globals: true, testTimeout: 15_000 },
});
