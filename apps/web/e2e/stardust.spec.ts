import { type Browser, expect, type Page, test } from "@playwright/test";
import { expectAccessible, overflow } from "./accessibility.ts";
import { invitePerson } from "./accounts.ts";
import { signIn } from "./trips.ts";

const MIDDAY = Date.parse("2030-01-05T12:00:00+01:00");
const PARK = "dae968d5-630d-4719-8b06-3d107e944401";
const PETER_PAN = "7c5b2c2d-1082-4e5c-b155-dc492db16e6e";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";

const ride = (id: string, waitTime: number) => ({
  entityType: "ATTRACTION",
  id,
  name: id,
  parkId: PARK,
  status: "OPERATING",
  queue: { STANDBY: { waitTime } },
  lastUpdated: new Date(MIDDAY).toISOString(),
});
const openAllDay = [
  {
    type: "OPERATING",
    openingTime: new Date(MIDDAY - 3 * 3_600_000).toISOString(),
    closingTime: new Date(MIDDAY + 9 * 3_600_000).toISOString(),
  },
];

async function visit(page: Page, browser: Browser) {
  const owner = await (await browser.newContext()).newPage();
  const guest = await invitePerson(owner);
  await owner.context().close();
  const answerWith = (json: object) => ({
    headers: { "access-control-allow-origin": "*" },
    json,
  });
  await signIn(page, guest);
  await page.route("https://api.themeparks.wiki/**/live", (route) =>
    route.fulfill(answerWith({ liveData: [ride(PETER_PAN, 25), ride(DUMBO, 5)] })),
  );
  await page.route("https://api.themeparks.wiki/**/schedule**", (route) =>
    route.fulfill(
      answerWith({ schedule: openAllDay, parks: [{ id: PARK, schedule: openAllDay }] }),
    ),
  );
  await page.clock.setFixedTime(MIDDAY);
  await page.goto("/app");
}

const stardust = (page: Page) => page.getByRole("dialog", { name: "Stardust" });
const openStardust = (page: Page) =>
  page.getByRole("button", { name: "Open Stardust" }).and(page.locator(":visible")).click();

test("a question is answered from the planner, and its card joins the day", {
  tag: "@both-sizes",
}, async ({ page, browser }) => {
  await visit(page, browser);
  await openStardust(page);
  const panel = stardust(page);
  await expect(panel.getByRole("heading", { name: "Where shall the day go?" })).toBeVisible();
  await expectAccessible(page);
  await panel.getByRole("button", { name: "What if it rains?" }).click();
  await expect(panel.getByText(/^Peter Pan's Flight is your best bet/)).toBeVisible();
  await panel.getByRole("button", { name: "Add to day" }).click();
  await expect(panel.getByRole("button", { name: "Undo" })).toBeFocused();
  await expectAccessible(page);
  expect(await overflow(page)).toBe(0);
  await panel.getByRole("button", { name: "Undo" }).click();
  await expect(panel.getByRole("button", { name: "Add to day" })).toBeFocused();
  await panel.getByRole("button", { name: "Add to day" }).click();
  await panel.getByRole("link", { name: "See it" }).click();
  await expect(page.locator("#your-day").getByText("Peter Pan's Flight").first()).toBeVisible();
  const isPhone = (page.viewportSize()?.width ?? 0) < 768;
  await expect(panel).toBeVisible({ visible: !isPhone });
  if (isPhone) await openStardust(page);
  await expect(panel.getByText(/^Peter Pan's Flight is your best bet/)).toBeVisible();
  await panel.getByRole("button", { name: "Close Stardust" }).click();
  await expect(panel).toBeHidden();
  if (!isPhone)
    await expect(
      page.getByRole("button", { name: "Open Stardust" }).and(page.locator(":visible")),
    ).toBeFocused();
});

test("it asks back, and never shows a number the planner didn't give, or hides a lost signal", async ({
  page,
  context,
  browser,
}) => {
  await visit(page, browser);
  await openStardust(page);
  const panel = stardust(page);
  const box = panel.getByRole("textbox", { name: "Message Stardust" });
  await box.fill("Where shall we eat?");
  await box.press("Enter");
  await panel.getByRole("button", { name: "Something quick" }).click();
  await expect(panel.getByText(/^Dumbo.* is your best bet/)).toBeVisible();
  await expect(panel.getByRole("button", { name: "A proper sit down" })).toHaveCount(0);

  await box.fill("How far is the walk?");
  await box.press("Enter");
  await expect(panel.getByText(/^I couldn’t answer that properly/)).toBeVisible();
  await expect(panel.getByText(/4 minute/)).toHaveCount(0);
  await expectAccessible(page);

  await panel.getByRole("button", { name: "New chat" }).click();
  await expect(panel.getByRole("heading", { name: "Where shall the day go?" })).toBeVisible();
  await context.setOffline(true);
  await expect(panel.getByText(/No signal/)).toBeVisible();
  await expect(panel.getByRole("button", { name: "What if it rains?" })).toBeDisabled();
});

test("someone signed out can still add to their day", async ({ page }) => {
  await page.route(/^https:/, (route) => route.abort());
  await page.goto("/app");
  await openStardust(page);
  const panel = stardust(page);
  await expect(panel.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await expectAccessible(page);
  await panel.getByRole("button", { name: "Add to your day" }).click();
  await expect(page.getByRole("dialog", { name: "What have you just done?" })).toBeVisible();
});
