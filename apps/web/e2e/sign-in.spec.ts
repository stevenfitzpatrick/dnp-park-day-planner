import { expect, test } from "@playwright/test";
import { expectAccessible, openSignIn, signInAs } from "./accounts.ts";

test.use({ serviceWorkers: "allow", contextOptions: { reducedMotion: "reduce" } });

test.beforeEach(({ page }) => openSignIn(page));

for (const colorScheme of ["light", "dark"] as const) {
  test(`an invited person signs in, stays signed in and signs out in ${colorScheme} mode`, async ({
    page,
    context,
  }) => {
    await page.emulateMedia({ colorScheme });
    await expect(page.getByRole("button", { name: /Your account/ })).toHaveCount(0);
    await expectAccessible(page);
    await signInAs(page, "owner@example.com");
    await expect(page.getByRole("heading", { name: "You're signed in" })).toBeVisible();
    await expect(page.getByText("Signed in as owner@example.com")).toBeVisible();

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
    await expectAccessible(page);
  });
}

test("someone who wasn't invited is told so, and gets no account", async ({ page }) => {
  await signInAs(page, "stranger@example.com");
  await expect(
    page.getByRole("heading", { name: "This Google account hasn't been invited" }),
  ).toBeVisible();
  await expectAccessible(page);
  await expect(page.getByRole("button", { name: /Your account/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});
