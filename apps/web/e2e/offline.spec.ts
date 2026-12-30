import { expect, type Page, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test.beforeEach(async ({ context }) => {
  await context.route(/^https:/, (route) => route.abort());
});

const visitOnce = async (page: Page) => {
  await page.goto("/app");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => caches.keys())).toHaveLength(1);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
};

test("after one visit, every screen opens without signal and keeps the trip", async ({
  page,
  context,
}) => {
  await visitOnce(page);
  await page.goto("/trip");
  await page.getByRole("button", { name: "Add a trip" }).click();
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  for (const end of ["Arrive", "Leave"]) await page.getByLabel(end, { exact: true }).fill(tomorrow);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.getByRole("button", { name: "Edit preferences" }).click();
  await page.getByRole("button", { name: "Pirates of the Caribbean" }).first().click();
  await context.setOffline(true);
  for (const [path, title] of [
    ["/rides", "Rides"],
    ["/today", "Today"],
    ["/about", "About"],
    ["/trip", "Trip"],
  ] as const) {
    await page.goto(path);
    await expect(page).toHaveTitle(`${title} | Park Day Planner`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await expect(page.getByText("Favourites: Pirates of the Caribbean")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].some(({ status }) => status === "loaded")))
    .toBe(true);
});

test("a signal too weak to answer still opens the app", async ({ page, context }) => {
  await visitOnce(page);
  const stuck = Promise.withResolvers<void>();
  await context.route("**/rides", () => stuck.promise);
  await page.goto("/rides");
  await expect(page.getByRole("heading", { level: 1, name: "Rides" })).toBeVisible();
  stuck.resolve();
});
