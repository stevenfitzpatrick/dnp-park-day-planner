import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

/** Every test fails on a console error, which includes content security policy violations. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    page.on("pageerror", (e) => problems.push(e.message));
    await use(page);
    expect(problems).toEqual([]);
  },
});
const answer = (page: Page, name: string) => page.getByRole("heading", { level: 2, name });

test("the worked example, done, replanned, undone and reset", async ({ page }) => {
  await page.goto("/app");
  await expect(answer(page, "Try It's a Small World")).toBeVisible();
  await expect(page.getByText("You should finish around 11:40")).toContainText(
    "reach lunch around 11:52, 23 minutes before your booking",
  );

  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(answer(page, "Head to lunch now")).toBeFocused();
  await expect(page.getByText("Done: It's a Small World")).toBeVisible();

  await page.reload();
  await expect(answer(page, "Head to lunch now")).toBeVisible();

  await page.getByRole("button", { name: "Undo last" }).click();
  await expect(answer(page, "Try It's a Small World")).toBeVisible();

  await page.getByRole("button", { name: "Skip today" }).click();
  await expect(answer(page, "Try Dumbo")).toBeVisible();
  await page.getByRole("link", { name: "Trip" }).click();
  await page.getByRole("button", { name: "Reset to the sample trip" }).click();
  await page.getByRole("link", { name: "Now" }).click();
  await expect(answer(page, "Try It's a Small World")).toBeVisible();
});

test("playground changes reach the Now screen", async ({ page }) => {
  await page.goto("/playground");
  const current = page.getByLabel("Current answer");
  await page.getByLabel("Start of lunch").fill("11:45");
  await expect(current).toContainText("Head to lunch now");
  await page.getByLabel("Start of lunch").fill("12:15");

  const wait = page.getByRole("textbox", { name: "It's a Small World wait" });
  await wait.fill("31");
  await wait.press("Enter");
  await expect(current).toContainText("Try Dumbo");
  await expect(page.getByText("31 min wait is over your 30 min limit")).toBeVisible();
  await page.getByRole("link", { name: "Now" }).click();
  await expect(answer(page, "Try Dumbo")).toBeVisible();
});

const paths = ["/app", "/today", "/trip", "/playground", "/about"];
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const path of paths) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} is accessible and fits the screen in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual(
        [],
      );
      expect(await overflow(page)).toBe(0);
    });
  }

  test(`${path} still fits with text at 200%`, async ({ page }) => {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await overflow(page)).toBe(0);
  });
}

test("the unofficial notice clears the tabs and leads to the About page", async ({ page }, {
  project,
}) => {
  await page.goto("/app");
  await expect(page.getByText("Unofficial fan project. Not affiliated with Disney.")).toBeVisible();
  const about = page.getByRole("link", { name: "About this planner" });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const [link, nav] = [
    await about.boundingBox(),
    await page.getByRole("navigation", { name: "Main" }).boundingBox(),
  ];
  if (!link || !nav) throw new Error("Missing link or navigation");
  expect(link.height).toBeGreaterThanOrEqual(44);
  const bottom = project.name === "phone" ? nav.y : (page.viewportSize()?.height ?? 0);
  expect(link.y + link.height).toBeLessThanOrEqual(bottom);
  await about.click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Not an official Disney product" }),
  ).toBeVisible();
});

test("keyboard focus is never hidden behind the header or tabs", async ({ page }) => {
  await page.goto("/playground");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const hidden = () =>
    page.evaluate(() => {
      const focused = document.activeElement;
      if (!focused?.closest("main") || focused.tagName === "MAIN") return null;
      const box = focused.getBoundingClientRect();
      const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const tabs = document.querySelector("nav")?.getBoundingClientRect().top ?? 0;
      const bottom = tabs > top ? tabs : window.innerHeight;
      return box.top < top || box.bottom > bottom ? focused.outerHTML : null;
    });
  const stops = await page.locator("main :is(button, input, select)").count();
  await page.locator("main").focus();
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let i = 0; i < stops; i++) {
      await page.keyboard.press(key);
      expect(await hidden()).toBeNull();
    }
  }
});

test("navigation is at the bottom on a phone and in the header on a desktop", async ({ page }, {
  project,
}) => {
  await page.goto("/app");
  const nav = page.getByRole("navigation", { name: "Main" });
  const main = page.getByRole("main");
  const [navBox, mainBox] = [await nav.boundingBox(), await main.boundingBox()];
  if (!navBox || !mainBox) throw new Error("Missing navigation or content");
  const { height } = page.viewportSize() ?? { height: 0 };
  if (project.name === "phone") expect(navBox.y + navBox.height).toBe(height);
  else expect(navBox.y + navBox.height).toBeLessThanOrEqual(mainBox.y);
});

test("a phone held sideways keeps the tabs at the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 932, height: 430 });
  await page.goto("/app");
  const nav = await page.getByRole("navigation", { name: "Main" }).boundingBox();
  expect(nav && nav.y + nav.height).toBe(430);
});

test("the sky moves until paused, and never for people who prefer less motion", async ({
  page,
}) => {
  const moving = () =>
    page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === "running").length > 0,
    );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/app");
  await expect.poll(moving).toBe(true);
  await page.getByRole("button", { name: "Pause the stars" }).click();
  await expect.poll(moving).toBe(false);
  for (const visitor of [".duel", ".shooting-star"])
    await expect(page.locator(visitor).first()).toHaveCSS("display", "none");
  await page.getByRole("button", { name: "Play the stars" }).click();
  await expect.poll(moving).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(moving).toBe(false);
  await expect(page.getByRole("button", { name: "Pause the stars" })).toBeHidden();
});

for (const width of [320, 360, 412]) {
  test(`times and badges stay level with their names at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: "Rides not running" })).toBeVisible();
    const drops = await page
      .getByRole("main")
      .getByRole("listitem")
      .evaluateAll((rows) =>
        rows.map(({ children: [name, aside] }) =>
          name && aside
            ? aside.getBoundingClientRect().top - name.getBoundingClientRect().top
            : null,
        ),
      );
    expect(drops.length).toBeGreaterThan(0);
    expect(new Set(drops)).toEqual(new Set([0]));
  });

  test(`the ride timings share one row with clear gaps at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/app");
    const values = page.getByRole("definition");
    await expect(values).toHaveText(["3 min", "10 min", "12 min", "12 min", "13 min"]);
    const boxes = await values.evaluateAll((items) =>
      items.map((item) => {
        const rects = [...item.childNodes].flatMap((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return [...range.getClientRects()].filter((rect) => rect.width > 0);
        });
        return {
          left: Math.min(...rects.map((rect) => rect.left)),
          right: Math.max(...rects.map((rect) => rect.right)),
          top: Math.min(...rects.map((rect) => rect.top)),
        };
      }),
    );
    expect(new Set(boxes.map((box) => box.top)).size).toBe(1);
    const gaps = boxes.slice(1).map((box, i) => box.left - (boxes[i]?.right ?? box.left));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(16);
  });
}
