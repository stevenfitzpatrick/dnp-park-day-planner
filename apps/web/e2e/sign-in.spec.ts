import { expect, test } from "@playwright/test";
import { expectAccessible } from "./accessibility.ts";
import { invitePerson, openSignIn, signInAs } from "./accounts.ts";

test.use({ serviceWorkers: "allow", contextOptions: { reducedMotion: "reduce" } });

test.beforeEach(async ({ page }) => {
  await openSignIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
});

test("an invited person signs in, stays signed in and signs out", async ({ page, context }) => {
  await expect(page.getByRole("button", { name: /Your account/ })).toHaveCount(0);
  await expectAccessible(page);
  await signInAs(page, "owner@example.com");
  await expect(page).toHaveURL("/trip");
  await expect(page.getByText("You're signed in", { exact: true })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/app");
  const account = page.getByRole("button", { name: /Your account/ });
  await account.click();
  await expect(page.getByRole("dialog", { name: "Your trips" })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();

  await context.setOffline(true);
  await page.goto("/trip");
  await account.click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("We couldn't sign you out.")).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(account).toHaveCount(0);
  await page.keyboard.press("Escape");
  const signIn = page.getByRole("button", { name: "Sign in", exact: true });
  await expect(signIn).toBeFocused();
  await signIn.click();
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

test("someone who wasn't invited is told so, and gets no account", async ({ page }) => {
  await signInAs(page, "stranger@example.com");
  await expect(
    page.getByRole("heading", { name: "This Google account hasn't been invited" }),
  ).toBeVisible();
  await expectAccessible(page);
  await expect(page.getByRole("button", { name: /Your account/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

test("signing in from the header returns to the same screen and says so", async ({ page }) => {
  await page.goto("/rides");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await signInAs(page, "owner@example.com");
  await expect(page).toHaveURL("/rides");
  const notice = page.getByText("You're signed in", { exact: true });
  await expect(notice).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: /Your account/ })).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test("someone can delete their account, and needs a new invite to return", async ({
  browser,
  page,
}) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await openSignIn(page, [email]);
  await signInAs(page, email);
  const account = page.getByRole("button", { name: /Your account/ });
  await account.click();
  const remove = page.getByRole("button", { name: "Delete my account" });
  await remove.click();
  await expect(page.getByRole("alertdialog", { name: "Delete your account?" })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(remove).toBeFocused();

  await page.context().setOffline(true);
  await remove.click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByText("We couldn't delete your account.")).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByRole("alertdialog")).toBeHidden();

  await remove.click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByText("Your account is deleted", { exact: true })).toBeVisible();
  await expect(account).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeFocused();

  await page.goto("/sign-in");
  await signInAs(page, email);
  await expect(
    page.getByRole("heading", { name: "This Google account hasn't been invited" }),
  ).toBeVisible();
});
