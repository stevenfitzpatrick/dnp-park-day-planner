import { type Browser, expect, type Page, test } from "@playwright/test";
import { expectAccessible } from "./accessibility.ts";
import { invitePerson } from "./accounts.ts";
import {
  editTrip,
  keepTripOnDevice,
  newDevice,
  openTrip,
  reachesAccount,
  saveFirstTrip,
} from "./trips.ts";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const shareButton = (page: Page) => page.getByRole("button", { name: "Share trip" });
const sharePanel = (page: Page) => page.getByRole("dialog", { name: "Share this trip" });
const accept = (page: Page) => page.getByRole("button", { name: "Accept trip" });
const thrills = (page: Page) => page.getByRole("switch", { name: "Avoid thrill rides" });

async function ownerSharingWith(browser: Browser, page: Page) {
  const owner = await invitePerson(await (await browser.newContext()).newPage());
  const guest = `guest-${crypto.randomUUID()}@example.com`;
  await saveFirstTrip(page, owner);
  await shareButton(page).click();
  const panel = sharePanel(page);
  await panel.getByLabel("Their Google email address").fill(guest);
  await panel.getByRole("button", { name: "Add", exact: true }).click();
  await expect(panel.getByRole("heading", { name: `Is ${guest} right?` })).toBeFocused();
  await panel.getByRole("button", { name: "Yes, add them" }).click();
  await expect(panel.getByText(`${guest} is added.`)).toBeFocused();
  await expect(panel.getByText(/Hasn't joined yet. Invite ends/)).toBeVisible();
  return { guest, panel };
}

test("saving a trip from the share panel leaves it open, ready to share", async ({
  browser,
  page,
}) => {
  const owner = await invitePerson(await (await browser.newContext()).newPage());
  await keepTripOnDevice(page, owner);
  await shareButton(page).click();
  const panel = sharePanel(page);
  await panel.getByRole("button", { name: "Save to my account" }).click();
  await expect(panel.getByLabel("Their Google email address")).toBeVisible();
  await expect(panel.getByText(/They sign in with Google/)).toBeFocused();
});

test("a shared trip is accepted, changed by its guest, then taken back", async ({
  browser,
  page,
}) => {
  const { guest, panel } = await ownerSharingWith(browser, page);
  await expectAccessible(page);

  const other = await newDevice(browser, guest);
  await expect(other.getByRole("heading", { name: "Accept this trip?" })).toBeVisible();
  await expect(other.getByRole("heading", { name: "No trip yet" })).toHaveCount(0);
  await expectAccessible(other);
  await accept(other).click();
  await expect(openTrip(other)).toBeVisible();
  await expect(other.getByRole("button", { name: "Delete this trip" })).toHaveCount(0);
  await editTrip(other);
  const before = await thrills(other).isChecked();
  await reachesAccount(other, () => thrills(other).click());

  await page.reload();
  await editTrip(page);
  await expect(thrills(page)).toBeChecked({ checked: !before });
  await shareButton(page).click();
  await panel.getByRole("button", { name: /^Remove/ }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(panel.getByText(/can't see this trip any more/)).toBeFocused();
  await other.reload();
  await expect(other.getByRole("heading", { name: "No trip yet" })).toBeVisible();
});

test("a guest can see who is on the trip, and leave it", async ({ browser, page }) => {
  const { guest } = await ownerSharingWith(browser, page);
  const other = await newDevice(browser, guest);
  await accept(other).click();
  await other.getByRole("button", { name: "Who's on this trip" }).click();
  const panel = other.getByRole("dialog", { name: "Who's on this trip" });
  await expect(panel.getByText("Created this trip")).toBeVisible();
  await expect(panel.getByText("You", { exact: true })).toBeVisible();
  await expectAccessible(other);
  await panel.getByRole("button", { name: "Leave this trip" }).click();
  await other.getByRole("button", { name: "Leave", exact: true }).click();
  await expect(other.getByText("You've left the trip")).toBeVisible();
  await expect(other.getByRole("heading", { name: "No trip yet" })).toBeVisible();
  await page.reload();
  await expect(openTrip(page)).toBeVisible();
});

test("an invite can be turned down, and a wrong address is caught or cancelled", async ({
  browser,
  page,
}) => {
  const { guest, panel } = await ownerSharingWith(browser, page);
  await panel.getByLabel("Their Google email address").fill("sam@");
  await panel.getByRole("button", { name: "Add", exact: true }).click();
  await expect(panel.getByText(/Type a full email address/)).toBeVisible();

  const other = await newDevice(browser, guest);
  await other.getByRole("button", { name: "No thanks" }).click();
  await other.getByRole("button", { name: "Turn it down" }).click();
  await expect(accept(other)).toHaveCount(0);

  await page.reload();
  await shareButton(page).click();
  await panel.getByLabel("Their Google email address").fill("wrong@example.com");
  await panel.getByRole("button", { name: "Add", exact: true }).click();
  await panel.getByRole("button", { name: "Yes, add them" }).click();
  await panel.getByRole("button", { name: "Cancel the invite for wrong@example.com" }).click();
  await expect(panel.getByText("The invite for wrong@example.com is cancelled.")).toBeVisible();
});
