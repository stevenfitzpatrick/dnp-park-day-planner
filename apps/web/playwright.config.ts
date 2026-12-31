import { defineConfig, devices } from "@playwright/test";

const port = 4173;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

/** Runs against the production build, so the content security policy is tested too. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  ...(process.env.CI && { workers: "100%" }),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "on-first-retry",
    serviceWorkers: "block",
    ...(executablePath && { launchOptions: { executablePath } }),
  },
  projects: [
    { name: "phone", grepInvert: /@desktop-only/, use: { ...devices["Pixel 7"] } },
    {
      name: "desktop",
      grep: /@both-sizes|@desktop-only/,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: `pnpm build && pnpm preview --host 127.0.0.1 --port ${port} --strictPort`,
      port,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "node ../api/src/test/browser-server.ts",
      port: 4174,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
