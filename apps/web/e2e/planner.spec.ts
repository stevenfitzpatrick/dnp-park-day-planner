import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

/** Every test fails on a console error, which includes content security policy violations. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    page.on("pageerror", (e) => problems.push(e.message));
    await use(page);
    expect(problems).toEqual([]);
  },
});
const answer = (page: Page, name: string) => page.getByRole("heading", { level: 2, name });

test("the worked example, done, replanned, undone and reset", async ({ page }) => {
  await page.goto("/app");
  await expect(answer(page, "Try It's a Small World")).toBeVisible();
  await expect(page.getByText("You should finish around 11:40")).toContainText(
    "reach lunch around 11:52, 23 minutes before your booking",
  );

  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(answer(page, "Head to lunch now")).toBeFocused();
  await expect(page.getByText("Done: It's a Small World")).toBeVisible();

  await page.reload();
  await expect(answer(page, "Head to lunch now")).toBeVisible();

  await page.getByRole("button", { name: "Undo last" }).click();
  await expect(answer(page, "Try It's a Small World")).toBeVisible();

  await page.getByRole("button", { name: "Skip today" }).click();
  await expect(answer(page, "Try Dumbo")).toBeVisible();
  await page.getByRole("link", { name: "Trip" }).click();
  await page.getByRole("button", { name: "Reset to the sample trip" }).click();
  await page.getByRole("link", { name: "Now" }).click();
  await expect(answer(page, "Try It's a Small World")).toBeVisible();
});

test("playground changes reach the Now screen", async ({ page }) => {
  await page.goto("/playground");
  const current = page.getByLabel("Current answer");
  await page.getByLabel("Start of lunch").fill("11:45");
  await expect(current).toContainText("Head to lunch now");
  await page.getByLabel("Start of lunch").fill("12:15");

  const wait = page.getByRole("textbox", { name: "It's a Small World wait" });
  await wait.fill("31");
  await wait.press("Enter");
  await expect(current).toContainText("Try Dumbo");
  await expect(page.getByText("31 min wait is over your 30 min limit")).toBeVisible();
  await page.getByRole("link", { name: "Now" }).click();
  await expect(answer(page, "Try Dumbo")).toBeVisible();
});

for (const path of ["/app", "/today", "/trip", "/playground"]) {
  test(`${path} is accessible and fits a phone`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual(
      [],
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}
