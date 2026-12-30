import { type Browser, expect, type Page, test } from "@playwright/test";
import { sampleTrip } from "../src/state/trip.ts";
import { expectAccessible, invitePerson, openSignIn, signInAs } from "./accounts.ts";

test.use({ serviceWorkers: "allow", contextOptions: { reducedMotion: "reduce" } });

const ownTrip = {
  ...sampleTrip,
  stage: "own",
  plan: {
    ...sampleTrip.plan,
    dates: { first: "2090-02-01", last: "2090-02-03" },
    arrivesAt: null,
    leavesAt: null,
    bookings: [],
    parkByDay: {},
  },
};

const signIn = async (page: Page, email: string) => {
  await openSignIn(page, [email]);
  await signInAs(page, email);
  await expect(page.getByRole("heading", { name: "You're signed in" })).toBeVisible();
};

const newDevice = async (browser: Browser, email: string) => {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, email);
  return page;
};

const thrills = (page: Page) => page.getByRole("switch", { name: "Avoid thrill rides" });
const outdoors = (page: Page) => page.getByRole("switch", { name: "Avoid outdoor rides" });
const saved = (page: Page) => page.getByText("Saved to your account.", { exact: true });

const saveFirstTrip = async (page: Page, email: string) => {
  await openSignIn(page, [email]);
  await page.evaluate(
    (trip) => localStorage.setItem("park-day-planner:trip", JSON.stringify(trip)),
    ownTrip,
  );
  await signIn(page, email);
  await page.goto("/trip");
  await page.getByRole("button", { name: "Save to my account" }).click();
  await expect(saved(page)).toBeVisible();
};

test("a trip saved on one device opens on another, and changes on both are kept", async ({
  browser,
  page,
}) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await saveFirstTrip(page, email);
  await expectAccessible(page);

  const other = await newDevice(browser, email);
  await other.goto("/trip");
  await expect(saved(other)).toBeVisible();

  await page.context().setOffline(true);
  await thrills(page).click();
  await expect(page.getByText(/send it to your account when we can reach it/)).toBeVisible();
  const outdoorsBefore = await outdoors(other).isChecked();
  const thrillsNow = await thrills(page).isChecked();
  await outdoors(other).click();
  await expect(saved(other)).toBeVisible();
  await page.context().setOffline(false);
  await expect(saved(page)).toBeVisible();
  await expect(outdoors(page)).toBeChecked({ checked: !outdoorsBefore });
  await expect(thrills(page)).toBeChecked({ checked: thrillsNow });

  await other.reload();
  await expect(thrills(other)).toBeChecked({ checked: thrillsNow });
});

test("a second trip can be added and opened, and signing out clears them", async ({
  browser,
  page,
}) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await saveFirstTrip(page, email);
  const account = page.getByRole("button", { name: /Your account/ });
  await account.click();
  const panel = page.getByRole("dialog", { name: "Your trips" });
  await expect(panel.getByText("1 to 3 February")).toBeVisible();
  await expect(panel.getByText("Open now")).toBeVisible();
  await expectAccessible(page);
  await panel.getByRole("button", { name: "Add a trip" }).click();
  await expect(page).toHaveURL(/welcome/);

  await page.goto("/trip");
  await page.getByRole("button", { name: "Open 1 to 3 February" }).click();
  await expect(saved(page)).toBeVisible();

  await account.click();
  await panel.getByRole("button", { name: "Sign out" }).click();
  await expect(account).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "No trip yet" })).toBeVisible();
});

test("a deleted trip goes from every device", async ({ browser, page }) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await saveFirstTrip(page, email);
  const other = await newDevice(browser, email);
  await other.goto("/trip");
  await expect(saved(other)).toBeVisible();
  await page.getByRole("button", { name: "Delete this trip" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No trip yet" })).toBeVisible();
  await other.reload();
  await expect(other.getByRole("heading", { name: "That trip has gone" })).toBeVisible();
});
