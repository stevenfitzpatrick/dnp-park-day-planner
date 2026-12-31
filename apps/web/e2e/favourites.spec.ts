import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectAccessible } from "./accessibility.ts";
import { invitePerson } from "./accounts.ts";
import { signIn } from "./trips.ts";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const showRides = async (page: Page, whenReady: () => Promise<void> = async () => {}) => {
  await page.context().route("https://api.themeparks.wiki/v1/entity/*/live", async (route) => {
    await whenReady();
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        liveData: [
          { id: "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9", name: "Example Carousel", waitTime: 5 },
          { id: "852d957c-382e-4afb-bb74-70c9a79055df", name: "Example Mountain", waitTime: 60 },
        ].map(({ waitTime, ...ride }) => ({
          ...ride,
          entityType: "ATTRACTION",
          parkId: "dae968d5-630d-4719-8b06-3d107e944401",
          status: "OPERATING",
          queue: { STANDBY: { waitTime } },
          lastUpdated: new Date().toISOString(),
        })),
      },
    });
  });
  await page.goto("/rides");
};
const star = (page: Page, name = "Big Thunder Mountain") =>
  page.getByRole("button", { name: `Favourite ${name}` });
const pressed = (page: Page) => expect(star(page)).toHaveAttribute("aria-pressed", "true");

const rightEdge = async (part: Locator) => {
  const { x, width } = (await part.boundingBox()) ?? { x: 0, width: 0 };
  return x + width;
};

const isAbove = async (page: Page) => {
  const [mountain, dumbo] = await Promise.all(
    [star(page), star(page, "Dumbo")].map((ride) => ride.boundingBox()),
  );
  return (mountain?.y ?? 0) < (dumbo?.y ?? 0);
};

test("a starred ride slides up to the favourites, and back down again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.context().route(/^https:/, (route) => route.abort());
  await showRides(page);
  await expect(star(page)).toBeVisible();
  expect(await isAbove(page)).toBe(false);
  await star(page).click();
  expect(await isAbove(page)).toBe(false);
  await expect.poll(() => isAbove(page)).toBe(true);
  await pressed(page);
  await expect(star(page)).toBeFocused();
  await expect(page.locator("[data-celebrating=true]")).toHaveCount(0);
  await page.reload();
  await pressed(page);
  expect(await isAbove(page)).toBe(true);
  await star(page).click();
  await expect.poll(() => isAbove(page)).toBe(false);
  await expect(star(page)).toBeFocused();
});

test("the favourites and tickets are accessible in light and dark mode", async ({ page }) => {
  await page.context().route(/^https:/, (route) => route.abort());
  await showRides(page);
  await star(page).click();
  const row = page.getByRole("listitem").filter({ has: star(page) });
  expect(await rightEdge(star(page))).toBeLessThanOrEqual(await rightEdge(row));
  await expectAccessible(page);
  await page.getByRole("button", { name: "Adventure World" }).click();
  await expect(page.getByText("No rides are reported open right now.")).toBeVisible();
});

test("Rides keeps the chosen park and filters while you look elsewhere", async ({ page }) => {
  await page.context().route(/^https:/, (route) => route.abort());
  await showRides(page);
  const park = page.getByRole("button", { name: "Disneyland", exact: true });
  const filter = page.getByRole("button", { name: /^Filter/ });
  await park.click();
  await filter.click();
  await page.getByRole("switch", { name: /^Premier Access/ }).click();
  const main = page.getByRole("navigation", { name: "Main" });
  await main.getByRole("link", { name: "Now" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Rides" })).toHaveCount(0);
  await main.getByRole("link", { name: "Rides" }).click();
  await expect(filter).toHaveText("Filter (1)");
  await expect(park).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(filter).toHaveText("Filter (1)");
  await expect(park).toHaveAttribute("aria-pressed", "true");
});

test("the filter count keeps the heading on one line at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await showRides(page);
  const filter = page.getByRole("button", { name: /^Filter/ });
  await filter.click();
  const top = (await filter.boundingBox())?.y;
  await page.getByRole("switch", { name: /^Premier Access/ }).click();
  await expect(filter).toHaveText("Filter (1)");
  expect((await filter.boundingBox())?.y).toBe(top);
  const heading = await page.getByRole("heading", { name: "Queue times" }).boundingBox();
  expect(heading?.y).toBeGreaterThan(top ?? 0);
});

test("the open filters are accessible in light and dark mode", async ({ page }) => {
  await page.context().route(/^https:/, (route) => route.abort());
  await showRides(page);
  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("switch", { name: /^Premier Access/ }).click();
  await expect(page.getByText("1 open ride matches.")).toBeVisible();
  await expect(star(page, "Dumbo")).toHaveCount(0);
  await expectAccessible(page);
});

test("favourites join the account on signing in, and leave on signing out", async ({
  browser,
  page,
}) => {
  const email = await invitePerson(await (await browser.newContext()).newPage());
  await page.context().route(/^https:/, (route) => route.abort());
  await showRides(page);
  await star(page).click();
  const saved = page.waitForResponse(
    (response) => response.url().includes("/api/favourites/") && response.ok(),
  );
  await signIn(page, email);
  await saved;

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await showRides(other);
  await pressed(other);

  await other.getByRole("button", { name: /^Your account/ }).click();
  await other.getByRole("button", { name: "Sign out" }).click();
  await expect(star(other)).toHaveAttribute("aria-pressed", "false");
});

test("the park tickets share one line at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await showRides(page);
  const tickets = page.getByRole("group", { name: "Park" }).getByRole("button");
  await expect(tickets).toHaveCount(3);
  const tops = await tickets.evaluateAll((items) =>
    items.map((ticket) => ticket.getBoundingClientRect().top),
  );
  expect(new Set(tops).size).toBe(1);
});

test("the page keeps its place while the queues load", async ({ page }) => {
  const answer = Promise.withResolvers<void>();
  await showRides(page, () => answer.promise);
  await expect(page.getByText("Checking the queues.")).toBeVisible();
  await expect(page.getByRole("contentinfo")).not.toBeInViewport();
  const places = async () =>
    Promise.all(
      [
        page.getByRole("group", { name: "Park" }),
        page.getByRole("button", { name: "Refresh queue times" }),
      ].map((part) => part.boundingBox()),
    );
  const loading = await places();
  answer.resolve();
  await expect(star(page)).toBeVisible();
  expect(await places()).toEqual(loading);
});

test("the page waits for its lettering, so the header does not change height", {
  tag: "@both-sizes",
}, async ({ page }) => {
  await page.addInitScript(() => {
    const measure = () => {
      const menu = document.querySelector("header nav");
      if (menu) {
        const seen = new Set(document.documentElement.dataset.menuWidths?.split(" "));
        seen.add(String(menu.getBoundingClientRect().width));
        document.documentElement.dataset.menuWidths = [...seen].join(" ");
      }
      requestAnimationFrame(measure);
    };
    measure();
  });
  const font = Promise.withResolvers<void>();
  await page.route(/cabin-latin-wght.*woff2/, async (route) => {
    await font.promise;
    await route.continue();
  });
  await page.goto("/rides", { waitUntil: "commit" });
  await page.waitForFunction(() => document.fonts.status === "loading");
  await expect(page.getByRole("banner")).toHaveCount(0);
  font.resolve();
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByText("Unofficial fan project.")).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveAttribute("data-menu-widths", /^[\d.]+$/);
});

test("the page still opens when its lettering never arrives", async ({ page }) => {
  await page.route(/woff2/, (route) => route.abort());
  await page.goto("/rides");
  await expect(page.getByRole("banner")).toBeVisible();
});
