import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    ssr: "src/live.ts",
    target: "node24",
    rolldownOptions: { output: { entryFileNames: "[name].mjs", codeSplitting: false } },
  },
  ssr: { noExternal: true },
  test: { hookTimeout: 30_000 },
});
