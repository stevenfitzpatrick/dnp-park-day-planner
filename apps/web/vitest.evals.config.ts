import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Asks real models, which costs money, so it is never part of `pnpm test`. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    include: ["evals/**/*.eval.ts"],
    testTimeout: 180_000,
    maxConcurrency: 4,
  },
});
