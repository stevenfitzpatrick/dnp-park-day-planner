import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

test.use({ serviceWorkers: "allow", contextOptions: { reducedMotion: "reduce" } });

test.beforeEach(async ({ context, page }, { project, retry, title }) => {
  const visitor = [...`${project.name}${retry}${title}`].reduce(
    (sum, c) => sum + c.charCodeAt(0),
    0,
  );
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${visitor % 250}` });
  await context.route(/^https:/, (route) => route.abort());
  await context.route("https://accounts.google.com/**", (route) => {
    const asked = new URL(route.request().url()).searchParams;
    const back = (email: string) =>
      `${asked.get("redirect_uri")}?${new URLSearchParams({ code: email, state: asked.get("state") ?? "" })}`;
    return route.fulfill({
      contentType: "text/html",
      body: ["owner@example.com", "stranger@example.com"]
        .map((email) => `<p><a href="${back(email).replaceAll("&", "&amp;")}">${email}</a></p>`)
        .join(""),
    });
  });
  await page.goto("/sign-in");
  await page.evaluate(() => navigator.serviceWorker.ready);
});

const signInAs = async (page: Page, email: string) => {
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.getByRole("link", { name: email }).click();
};

const expectAccessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await overflow()).toBe(0);
};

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
    await expect(page.getByRole("dialog", { name: "Your account" })).toBeVisible();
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
