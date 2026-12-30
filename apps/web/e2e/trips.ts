import { type Browser, expect, type Page } from "@playwright/test";
import { sampleTrip } from "../src/state/trip.ts";
import { expectSignedIn, openSignIn, signInAs } from "./accounts.ts";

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

export const signIn = async (page: Page, email: string) => {
  await openSignIn(page, [email]);
  await signInAs(page, email);
  await expectSignedIn(page);
};

export const newDevice = async (browser: Browser, email: string) => {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, email);
  return page;
};

export const saved = (page: Page) => page.getByText("Saved to your account.", { exact: true });

export const saveFirstTrip = async (page: Page, email: string) => {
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
