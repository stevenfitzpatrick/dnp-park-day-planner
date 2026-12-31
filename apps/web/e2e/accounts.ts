import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const STRANGER = "stranger@example.com";
const OWNER = "owner@example.com";

const madeUpAddress = () =>
  `10.${Array.from({ length: 3 }, () => Math.floor(Math.random() * 250)).join(".")}`;

export async function openSignIn(page: Page, people = [OWNER, STRANGER]) {
  const context = page.context();
  await context.setExtraHTTPHeaders({ "x-forwarded-for": madeUpAddress() });
  await context.route(/^https:/, (route) => route.abort());
  await context.route("https://accounts.google.com/**", (route) => {
    const asked = new URL(route.request().url()).searchParams;
    const back = (email: string) =>
      `${asked.get("redirect_uri")}?${new URLSearchParams({ code: email, state: asked.get("state") ?? "" })}`;
    return route.fulfill({
      contentType: "text/html",
      body: people
        .map((email) => `<p><a href="${back(email).replaceAll("&", "&amp;")}">${email}</a></p>`)
        .join(""),
    });
  });
  await page.goto("/sign-in");
  await page.evaluate(() => navigator.serviceWorker.ready);
}

export async function signInAs(page: Page, email: string) {
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.getByRole("link", { name: email }).click();
}

export const expectSignedIn = (page: Page) =>
  expect(page.getByRole("banner").getByRole("button", { name: /^Your account/ })).toBeVisible();

export async function invitePerson(owner: Page): Promise<string> {
  const email = `guest-${crypto.randomUUID()}@example.com`;
  await openSignIn(owner);
  await signInAs(owner, OWNER);
  await expectSignedIn(owner);
  const status = await owner.evaluate(async (address) => {
    const response = await fetch("/api/invites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: address }),
    });
    return response.status;
  }, email);
  expect(status).toBe(201);
  return email;
}

export const transitionsToFinish = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(
        () => document.getAnimations().filter((motion) => motion instanceof CSSTransition).length,
      ),
    )
    .toBe(0);

export async function expectAccessible(page: Page) {
  await transitionsToFinish(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}
