import { expect, type Page, test } from "@playwright/test";
import { expectAccessible } from "./accessibility.ts";
import { invitePerson } from "./accounts.ts";
import { editTrip, newDevice, openTrip, reachesAccount, saveFirstTrip } from "./trips.ts";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const thrills = (page: Page) => page.getByRole("switch", { name: "Avoid thrill rides" });
const outdoors = (page: Page) => page.getByRole("switch", { name: "Avoid outdoor rides" });

test("a trip saved on one device opens on another, and changes on both are kept", async ({
  browser,
  page,
}) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await saveFirstTrip(page, email);
  await expectAccessible(page);

  const other = await newDevice(browser, email);
  await other.goto("/trip");
  await editTrip(other);
  await editTrip(page);

  await page.context().setOffline(true);
  await thrills(page).click();
  await expect(page.getByText(/send it to your account when we can reach it/)).toBeVisible();
  const outdoorsBefore = await outdoors(other).isChecked();
  const thrillsNow = await thrills(page).isChecked();
  await reachesAccount(other, () => outdoors(other).click());
  await reachesAccount(page, () => page.context().setOffline(false));
  await expect(page.getByText(/send it to your account when we can reach it/)).toHaveCount(0);
  await expect(outdoors(page)).toBeChecked({ checked: !outdoorsBefore });
  await expect(thrills(page)).toBeChecked({ checked: thrillsNow });

  await other.reload();
  await editTrip(other);
  await expect(thrills(other)).toBeChecked({ checked: thrillsNow });
});

test("leaving a half-added trip goes back to the last one, and signing out clears them", async ({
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
  await expect(panel.getByRole("button", { name: "Add a trip" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Add another trip" }).click();
  await expect(page).toHaveURL(/welcome/);

  await page.goto("/trip");
  await expect(openTrip(page)).toBeVisible();

  await account.click();
  await panel.getByRole("button", { name: "Sign out" }).click();
  await expect(account).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "No trip yet" })).toBeVisible();
});

test("a trip for today starts beside a later one, and the day follows the account", async ({
  browser,
  page,
}) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await saveFirstTrip(page, email);
  await page.goto("/today");
  await page.getByRole("button", { name: /^I did something/ }).click();
  await page.getByRole("combobox").fill("Picnic");
  await page.getByRole("option", { name: /^Add “Picnic”/ }).click();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await reachesAccount(page, () => page.getByRole("button", { name: "Add it" }).click());
  await page.getByRole("link", { name: "Trip", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open 1 to 3 February" })).toBeVisible();
  await expect(page.getByText("1 done so far")).toBeVisible();

  const other = await newDevice(browser, email);
  await other.goto("/today");
  await expect(other.getByText("Picnic")).toBeVisible();

  await page.getByRole("button", { name: "Open 1 to 3 February" }).click();
  await expect(page.getByRole("button", { name: /^Open (?!Stardust)/ })).toHaveCount(1);
});

test("a deleted trip goes from every device", async ({ browser, page }) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await saveFirstTrip(page, email);
  const other = await newDevice(browser, email);
  await other.goto("/trip");
  await expect(openTrip(other)).toBeVisible();
  await page.getByRole("button", { name: "Delete this trip" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No trip yet" })).toBeVisible();
  await other.reload();
  await expect(other.getByRole("heading", { name: "That trip has gone" })).toBeVisible();
});
