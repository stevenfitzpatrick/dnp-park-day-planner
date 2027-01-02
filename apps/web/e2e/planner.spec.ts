import { formatParisTime, parisTimeToInstant } from "@planner/planning-engine";
import { test as base, expect, type Page } from "@playwright/test";
import { sampleTrip, type Trip } from "../src/features/trips/utils/trip.ts";
import { expectAccessible, overflow, transitionsToFinish } from "./accessibility.ts";

const MIDDAY = Date.parse("2030-01-05T12:00:00+01:00");

const weatherNow = ({
  code,
  isDay,
  wind = 8,
}: {
  code: number;
  isDay: boolean;
  wind?: number;
}) => ({
  current: {
    time: MIDDAY / 1000,
    interval: 900,
    temperature_2m: 7.4,
    weather_code: code,
    is_day: isDay ? 1 : 0,
    wind_speed_10m: wind,
  },
});

const ridesToday = () => {
  const parks = ["dae968d5-630d-4719-8b06-3d107e944401", "ca888437-ebb4-4d50-aed2-d227f7096968"];
  const statuses = ["OPERATING", "OPERATING", "OPERATING", "OPERATING", "DOWN", "CLOSED"];
  return {
    liveData: Array.from({ length: 24 }, (_, i) => {
      const status = statuses[i % statuses.length];
      return {
        entityType: "ATTRACTION",
        id: REAL_RIDE_IDS[i] ?? `ride-${i}`,
        name: i % 5 === 0 ? `The Example Ride with an Unusually Long Name ${i}` : `Ride ${i}`,
        parkId: parks[i % 2],
        status,
        queue: { STANDBY: { waitTime: status === "OPERATING" ? i * 5 : null } },
        lastUpdated: new Date(MIDDAY).toISOString(),
      };
    }),
  };
};

const REAL_RIDE_IDS = [
  "852d957c-382e-4afb-bb74-70c9a79055df",
  "3a1cd3f7-9c42-4f9b-90fa-dab7ba113862",
];

const hoursToday = () => ({
  schedule: [
    {
      type: "OPERATING",
      openingTime: new Date(MIDDAY - 60_000).toISOString(),
      closingTime: new Date(MIDDAY + 60 * 60_000).toISOString(),
    },
  ],
});

const showsToday = () => {
  const soon = new Date(MIDDAY + 60_000).toISOString();
  const show = (name: string, externalId: string) => ({
    entityType: "SHOW",
    name,
    externalId,
    parkId: "ca888437-ebb4-4d50-aed2-d227f7096968",
    status: "OPERATING",
    showtimes: [{ startTime: soon }],
  });
  return {
    liveData: [
      show("Example Winter Lights Street Parade", "P2GS01"),
      show("Example Musical: a Long Adventure", "P2GS02"),
    ],
  };
};

const PARK_IDS = {
  disneyland: "dae968d5-630d-4719-8b06-3d107e944401",
  adventureWorld: "ca888437-ebb4-4d50-aed2-d227f7096968",
};
type Hours = { opensIn: number; closesIn: number }[];
const parkSchedule = (disneyland: Hours, adventureWorld: Hours = disneyland) => {
  const fromNow = (minutes: number) => new Date(MIDDAY + minutes * 60_000).toISOString();
  const park = (id: string, hours: Hours) => ({
    id,
    schedule: hours.map(({ opensIn, closesIn }) => ({
      type: "OPERATING",
      openingTime: fromNow(opensIn),
      closingTime: fromNow(closesIn),
    })),
  });
  return {
    parks: [park(PARK_IDS.disneyland, disneyland), park(PARK_IDS.adventureWorld, adventureWorld)],
  };
};
const OPEN: Hours = [{ opensIn: -300, closesIn: 300 }];
const WAKING: Hours = [{ opensIn: 35, closesIn: 600 }];
const CLOSING: Hours = [{ opensIn: -600, closesIn: 25 }];
const RESORT_ID = "e8d0207f-da8a-4048-bec8-117aa946b2c2";
const setParkHours = (page: Page, schedule: ReturnType<typeof parkSchedule>) =>
  page.route(`https://api.themeparks.wiki/**/${RESORT_ID}/schedule`, (route) =>
    route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: schedule }),
  );

const TODAY = "2030-01-05";
const sameTime = (instant: string) => parisTimeToInstant(TODAY, formatParisTime(instant));
const ownTrip: Trip = {
  ...sampleTrip,
  plan: {
    ...sampleTrip.plan,
    bookings: sampleTrip.plan.bookings.map((booking) => ({
      ...booking,
      startsAt: sameTime(booking.startsAt),
    })),
  },
  day: TODAY,
  now: sameTime(sampleTrip.now),
};

/**
 * Every test fails on a console error, which includes content security policy violations.
 * Tests start on a trip that is under way today unless they turn `firstVisit` on.
 */
const test = base.extend<{ page: Page; firstVisit: boolean }>({
  firstVisit: [false, { option: true }],
  page: async ({ page, firstVisit }, use) => {
    await page.clock.setFixedTime(MIDDAY);
    if (!firstVisit)
      await page.addInitScript((trip) => {
        if (!localStorage.getItem("park-day-planner:trip"))
          localStorage.setItem("park-day-planner:trip", trip);
      }, JSON.stringify(ownTrip));
    await page.route("https://api.open-meteo.com/**", (route) =>
      route.fulfill({
        headers: { "access-control-allow-origin": "*" },
        json: weatherNow({ code: 61, isDay: true }),
      }),
    );
    await page.route("https://api.themeparks.wiki/**", (route) =>
      route.fulfill({
        headers: { "access-control-allow-origin": "*" },
        json: route.request().url().endsWith("/schedule")
          ? hoursToday()
          : { liveData: [...showsToday().liveData, ...ridesToday().liveData] },
      }),
    );
    await setParkHours(page, parkSchedule(OPEN));
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    page.on("pageerror", (e) => problems.push(e.message));
    await use(page);
    expect(problems).toEqual([]);
  },
});
const choose = async (page: Page, field: string, option: string) => {
  await page.getByRole("combobox", { name: field }).click();
  await page.getByRole("option", { name: option }).click();
};
const pickTime = async (page: Page, field: string, time: string) => {
  const [hour = "", minutes = ""] = time.split(":");
  const box = page.getByRole("group", { name: field });
  await box.getByRole("combobox", { name: "Hour" }).click();
  await page.getByRole("option", { name: hour, exact: true }).click();
  await box.getByRole("combobox", { name: "Minutes" }).click();
  await page.getByRole("option", { name: minutes, exact: true }).click();
};

test("the ride list sorts itself when new waits arrive", async ({ page }) => {
  let rides = [
    { status: "OPERATING", waitTime: 45 },
    { status: "OPERATING", waitTime: 50 },
    { status: "CLOSED", waitTime: 0 },
  ];
  await page.route("https://api.themeparks.wiki/v1/entity/*/live", (route) =>
    route.fulfill({
      json: {
        liveData: rides.map(({ status, waitTime }, i) => ({
          entityType: "ATTRACTION",
          id: `ride-${i}`,
          name: `Ride ${i}`,
          parkId: PARK_IDS.disneyland,
          status,
          queue: { STANDBY: { waitTime } },
          lastUpdated: new Date(MIDDAY).toISOString(),
        })),
      },
    }),
  );
  await page.clock.install({ time: MIDDAY });
  await page.goto("/rides");
  const names = page.getByRole("main").getByText(/^Ride \d$/);
  await expect(names).toHaveText(["Ride 0", "Ride 1", "Ride 2"]);
  const star = page
    .getByRole("listitem")
    .filter({ hasText: "Ride 1" })
    .getByRole("button", { name: /^Favourite/ });
  await star.focus();
  rides = [
    { status: "OPERATING", waitTime: 60 },
    { status: "OPERATING", waitTime: 50 },
    { status: "OPERATING", waitTime: 5 },
  ];
  await page.clock.fastForward("05:10");
  await expect(names).toHaveText(["Ride 2", "Ride 1", "Ride 0"]);
  rides = [
    { status: "OPERATING", waitTime: 60 },
    { status: "OPERATING", waitTime: 10 },
    { status: "OPERATING", waitTime: 30 },
  ];
  await page.clock.fastForward("05:10");
  await expect(names).toHaveText(["Ride 1", "Ride 2", "Ride 0"]);
  await expect(star).toBeFocused();
});

test("things join the day from any tab", async ({ page }) => {
  await page.goto("/rides");
  const ride = page.getByRole("button", { name: "Add Ride 2", exact: true });
  await ride.click();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Just been on it" }).click();
  await expect(ride).not.toHaveAttribute("aria-pressed");
  await expect(page.getByText("Been on it", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Added to your day at 12:00. Started a trip for today.", { exact: true }),
  ).toBeInViewport();

  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(page.getByRole("button", { name: "Open Stardust" })).toHaveCount(0);
  await page.getByRole("button", { name: "Add to your day", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "What have you just done?" });
  await sheet.getByRole("combobox").fill("musical");
  await expectAccessible(page);
  await sheet.getByRole("option", { name: /^Example Musical/ }).click();
  await expect(sheet.getByRole("heading", { name: "What time today?" })).toBeVisible();
  await expectAccessible(page);
  await sheet.getByRole("button", { name: "Add it" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText("Added to your day for 12:01", { exact: true })).toBeInViewport();

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("link", { name: "Today" }).click();
  const day = page.locator("#your-day");
  await expect(day.getByText("Example Musical: a Long Adventure")).toBeVisible();
  await expect(day.getByRole("button", { name: /^12:00 ?Ride 2/ })).toBeVisible();
});

test("a ride in the day can be moved, removed and brought back", async ({ page }) => {
  await page.goto("/rides");
  await page.getByRole("button", { name: "Add Ride 2", exact: true }).click();
  await page.getByRole("button", { name: "Just been on it" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("link", { name: "Today" }).click();
  const day = page.locator("#your-day");
  await day.getByRole("button", { name: /^12:00 ?Ride 2/ }).click();
  const change = page.getByRole("dialog", { name: "Ride 2" });
  await pickTime(page, "Time", "11:20");
  await expectAccessible(page);
  await change.getByRole("button", { name: "Save time" }).click();
  await page.reload();
  await day.getByRole("button", { name: /^11:20 ?Ride 2/ }).click();
  await change.getByRole("button", { name: "Remove" }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(day.getByRole("button", { name: /^11:20 ?Ride 2/ })).toBeVisible();
  await expectAccessible(page);
  expect(await overflow(page)).toBe(0);
});

test("a ride hoped for from Rides is ticked off in the day", { tag: "@both-sizes" }, async ({
  page,
}) => {
  await page.goto("/rides");
  await page.getByRole("button", { name: "Add Ride 2", exact: true }).click();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.getByText("On your wish list for today", { exact: true })).toBeInViewport();
  await page.reload();
  await page.getByRole("button", { name: "Change Ride 2 on your wish list" }).click();
  await expect(page.getByRole("button", { name: "Today", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("link", { name: "Today" }).click();
  const day = page.locator("#your-day");
  await expect(day.getByText("Hoping to ride")).toBeVisible();
  await expectAccessible(page);
  expect(await overflow(page)).toBe(0);
  await day.getByRole("button", { name: "Been on Ride 2" }).click();
  await expect(day.getByRole("heading", { level: 2, name: "Your day" })).toBeFocused();
  await expect(day.getByRole("button", { name: /^12:00 ?Ride 2/ })).toBeVisible();
  await expect(day.getByText("Hoping to ride")).toHaveCount(0);
});

test("the castle picture rests while it is scrolled away", async ({ page }) => {
  await page.goto("/rides");
  const running = () =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            ({ effect, playState }) =>
              playState === "running" &&
              effect instanceof KeyframeEffect &&
              effect.target?.closest(".scene"),
          ).length,
    );
  await expect(page.getByText("Open rides, shortest queue first.")).toBeVisible();
  await expect.poll(running).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(running).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(running).toBeGreaterThan(0);
});

const answer = (page: Page, name: string) => page.getByRole("heading", { level: 2, name });

test("Chrome finds nothing stopping the app from being installed", async ({ page }) => {
  await page.goto("/app");
  const chrome = await page.context().newCDPSession(page);
  const { errors } = await chrome.send("Page.getAppManifest");
  expect(errors).toEqual([]);
  const { installabilityErrors } = await chrome.send("Page.getInstallabilityErrors");
  expect(installabilityErrors.filter(({ errorId }) => errorId !== "in-incognito")).toEqual([]);
});

test("the home screen steps are accessible and fit", async ({ page }) => {
  await page.goto("/app");
  const button = page.getByRole("button", { name: "Add to home screen" });
  await button.click();
  const steps = page.getByRole("dialog", { name: "Add to home screen" });
  await expect(steps).toBeVisible();
  await expectNoAccessibilityProblems(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
  await steps.getByRole("button", { name: "Close" }).click();
  await expect(button).toBeFocused();
});

test("live weather in the header opens its details and source, and About credits it", async ({
  page,
}) => {
  await page.goto("/app");
  const weather = page.getByRole("button", { name: /^Live resort weather: 7°C rain$/ });
  expect((await weather.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await weather.click();
  const details = page.getByRole("dialog", { name: "Weather at the resort" });
  await expect(details.getByText("7°C, rain")).toBeInViewport();
  await expect(
    details.getByRole("link", { name: "Weather data by Open-Meteo.com" }),
  ).toHaveAttribute("href", "https://open-meteo.com/");
  await expect(page).toHaveURL(/\/app$/);
  await page.keyboard.press("Escape");
  await expect(details).toHaveCount(0);
  await page.getByRole("link", { name: "About this planner" }).click();
  const about = page.getByRole("main");
  await expect(about.getByRole("link", { name: "Weather data by Open-Meteo.com" })).toBeVisible();
  await expect(about.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
});

test("fireworks burst in front of the clouds, and stars shine behind them", async ({ page }) => {
  await page.route("https://api.open-meteo.com/**", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: weatherNow({ code: 3, isDay: false, wind: 8 }),
    }),
  );
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/app");
  await expect(page.locator(".scene-cloud")).toHaveCount(8);
  const paintedOverClouds = (selector: string) =>
    page.evaluate((target) => {
      const results = [...document.querySelectorAll(target)].flatMap((element) => {
        const box = element.getBoundingClientRect();
        const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        const depth = stack.indexOf(element);
        const clouds = stack.findIndex((layer) => layer.matches(".cloud-layer"));
        return depth < 0 || clouds < 0 ? [] : [depth < clouds];
      });
      return [...new Set(results)];
    }, selector);
  expect(await paintedOverClouds(".firework")).toEqual([true]);
  expect(await paintedOverClouds(".castle-frame .sparkle")).toEqual([false]);
});

const EVENING = new Date("2030-01-05T22:30:00Z");
const sleepingSchedule = () => ({
  parks: Object.values(PARK_IDS).map((id) => ({
    id,
    schedule: ["2030-01-05", "2030-01-06"].map((day) => ({
      type: "OPERATING",
      openingTime: `${day}T09:30:00+01:00`,
      closingTime: `${day}T21:00:00+01:00`,
    })),
  })),
});

for (const { mood, headline, schedule } of [
  { mood: "sleeping", headline: "Disneyland is sleeping", schedule: null },
  { mood: "opening-soon", headline: "Disneyland is waking up", schedule: WAKING },
  { mood: "closing-soon", headline: "Head to lunch", schedule: CLOSING },
]) {
  test(`the Now screen shows ${mood}`, async ({ page }) => {
    if (schedule === null) await page.clock.setFixedTime(EVENING);
    await setParkHours(page, schedule ? parkSchedule(schedule) : sleepingSchedule());
    await page.goto("/app");
    await expect(answer(page, headline)).toBeVisible();
    await expect(page.locator(".scene")).toHaveAttribute("data-mood", mood);
    await expect(page.getByRole("heading", { name: "Park vibes" })).toHaveCount(
      mood === "closing-soon" ? 1 : 0,
    );
    await expectNoAccessibilityProblems(page);
    if (mood !== "sleeping") return;
    await expect(
      page.getByRole("heading", { level: 3, name: "Start with Big Thunder Mountain" }),
    ).toBeVisible();
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await overflow(page)).toBe(0);
  });
}

const MAGIC_MORNING = "2030-01-05";
const magicMorning = async (page: Page, time: string) => {
  await page.clock.setFixedTime(new Date(`${MAGIC_MORNING}T${time}:00+01:00`));
  const hours = (type: string, opens: string, closes: string) => ({
    type,
    openingTime: `${MAGIC_MORNING}T${opens}:00+01:00`,
    closingTime: `${MAGIC_MORNING}T${closes}:00+01:00`,
  });
  const schedule = [hours("EXTRA_HOURS", "08:00", "09:00"), hours("OPERATING", "09:00", "21:00")];
  const rides = Array.from({ length: 16 }, (_, i) => ({
    entityType: "ATTRACTION",
    id: `ride-${i}`,
    name: i === 0 ? "The Example Ride with an Unusually Long Name" : `Ride ${i}`,
    parentId: Object.values(PARK_IDS)[i % 2],
    parkId: Object.values(PARK_IDS)[i % 2],
    status: i === 2 ? "CLOSED" : "OPERATING",
    queue: { STANDBY: { waitTime: i * 5 } },
  }));
  await page.route("https://api.themeparks.wiki/**", (route) => {
    const url = route.request().url();
    const parks = Object.values(PARK_IDS).map((id) => ({ id, schedule }));
    const early = !/ride-1[2-5]\//.test(url);
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: url.endsWith("/children")
        ? { children: rides }
        : url.endsWith("/live")
          ? { liveData: time < "08:00" ? [] : rides.slice(0, 12) }
          : url.includes("/ride-")
            ? { schedule: [hours("OPERATING", early ? "08:00" : "09:00", "21:00")] }
            : { parks },
    });
  });
};

test("Extra Magic Time lists the rides that are open early", async ({ page }) => {
  await magicMorning(page, "08:20");
  await page.goto("/app");
  await expect(answer(page, "Extra Magic Time is on")).toBeVisible();
  await expect(page.locator(".scene")).toHaveAttribute("data-mood", "opening-soon");
  const main = page.getByRole("main");
  await expect(main.getByText("Ride 11", { exact: true })).toBeVisible();
  await expect(main.getByText("Ride 12", { exact: true })).toHaveCount(0);
  await expect(main.getByText("Not open yet")).toHaveCount(1);
  await expect(main.getByText("40 min left")).toHaveCount(1);
  await expectNoAccessibilityProblems(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
});

test("opening the app again that morning does not ask for every ride's hours again", async ({
  page,
}) => {
  await magicMorning(page, "07:35");
  const asked: string[] = [];
  page.on("request", (request) => {
    if (/ride-\d+\/schedule$/.test(request.url())) asked.push(request.url());
  });
  await page.goto("/app");
  const main = page.getByRole("main");
  await expect(main.getByText("Ride 11", { exact: true })).toBeVisible();
  await expect(answer(page, "Extra Magic Time in 25 min")).toBeVisible();
  expect(asked).toHaveLength(16);
  await page.reload();
  await expect(main.getByText("Ride 11", { exact: true })).toBeVisible();
  expect(asked).toHaveLength(16);
});

test("Extra Magic Time stays hidden for a trip without it", async ({ page }) => {
  await magicMorning(page, "08:20");
  const { plan } = ownTrip;
  const withoutIt = {
    ...ownTrip,
    plan: { ...plan, stay: { ...plan.stay, extraMagicTime: false } },
  };
  await page.addInitScript(
    (trip) => localStorage.setItem("park-day-planner:trip", trip),
    JSON.stringify(withoutIt),
  );
  await page.goto("/app");
  await expect(answer(page, "Disneyland is waking up")).toBeVisible();
});

test("slow park hours hold the Now screen back only briefly", async ({ page }) => {
  await page.route(
    "https://api.themeparks.wiki/**/e8d0207f-da8a-4048-bec8-117aa946b2c2/schedule",
    () => {},
  );
  await page.goto("/app");
  await expect(page.locator(".settling").first()).toHaveCSS("opacity", "1");
  await expect(answer(page, "Finding what’s next")).toBeVisible();
});

const forecastFrom = (firstDay: number) => ({
  daily: {
    time: Array.from({ length: 16 }, (_, i) =>
      new Date(firstDay + i * 86_400_000).toISOString().slice(0, 10),
    ),
    weather_code: Array.from({ length: 16 }, (_, i) => [0, 2, 61, 73][i % 4]),
    temperature_2m_max: Array.from({ length: 16 }, (_, i) => 8 - i),
    temperature_2m_min: Array.from({ length: 16 }, (_, i) => 1 - i),
    precipitation_probability_max: Array.from({ length: 16 }, (_, i) => i * 6),
  },
});

test("the sleeping parks show tomorrow's weather without moving the page", async ({ page }) => {
  const { promise: mayAnswer, resolve: answerForecast } = Promise.withResolvers<void>();
  await page.clock.setFixedTime(EVENING);
  await setParkHours(page, sleepingSchedule());
  await page.route(/open-meteo\.com.*daily=/, async (route) => {
    await mayAnswer;
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        daily: {
          time: ["2030-01-05", "2030-01-06"],
          weather_code: [0, 61],
          temperature_2m_max: [15, 7.4],
          temperature_2m_min: [9, 2.2],
          precipitation_probability_max: [0, 80],
        },
      },
    });
  });
  await page.goto("/app");
  const card = page.getByRole("region", { name: "Disneyland is sleeping" });
  await expect(card.getByText("Checking the weather for tomorrow")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const height = async () => (await card.boundingBox())?.height;
  const before = await height();
  answerForecast();
  await expect(card.getByRole("heading", { name: "Rain tomorrow" })).toBeVisible();
  await expect(card).toContainText("Pack raincoats and spare socks. Wrap up warm");
  await expect(card).toContainText("High 7°, low 2°. 80% chance of rain.");
  expect(await height()).toBe(before);
  await expectNoAccessibilityProblems(page);
  await card.getByRole("button", { name: "About this weather" }).click();
  await expect(page.getByRole("link", { name: "Weather data by Open-Meteo.com" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
});

test("each trip day gets its weather without moving the page", async ({ page }) => {
  const noon = Date.UTC(2030, 0, 5, 12);
  const { promise: mayAnswer, resolve: answerForecast } = Promise.withResolvers<void>();
  await page.clock.setFixedTime(noon);
  await page.addInitScript(
    (trip) => localStorage.setItem("park-day-planner:trip", trip),
    JSON.stringify({
      ...sampleTrip,
      stage: "own",
      day: "2030-01-11",
      plan: { ...sampleTrip.plan, dates: { first: "2030-01-11", last: "2030-01-22" } },
    }),
  );
  await page.route(/open-meteo\.com.*daily=/, async (route) => {
    await mayAnswer;
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: forecastFrom(noon),
    });
  });
  await page.goto("/trip");
  const weather = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { level: 2, name: "Weather" }) });
  await expect(weather.getByText("Checking forecast")).toHaveCount(10);
  await expect(weather.getByText("Usual for January")).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  const height = async () => (await weather.boundingBox())?.height;
  const before = await height();
  answerForecast();
  await expect(weather.getByText("Early: partly cloudy").first()).toBeVisible();
  await expect(weather.getByRole("listitem")).toHaveCount(12);
  expect(await height()).toBe(before);
  await expectNoAccessibilityProblems(page);
  await weather.getByRole("button", { name: "About this weather" }).click();
  await expect(page.getByRole("link", { name: "Averages from Météo-France" })).toBeVisible();
  await expectNoAccessibilityProblems(page);
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
});

test("each trip day gets its park hours, then its shows and restaurants, without moving the page", async ({
  page,
}) => {
  const { promise: mayAnswer, resolve: answerFeeds } = Promise.withResolvers<void>();
  await page.addInitScript(
    (trip) => localStorage.setItem("park-day-planner:trip", trip),
    JSON.stringify({
      ...sampleTrip,
      stage: "own",
      day: "2030-01-06",
      plan: {
        ...sampleTrip.plan,
        dates: { first: "2030-01-06", last: "2030-01-07" },
        bookings: [],
      },
    }),
  );
  const answerWith = (path: string, json: unknown) =>
    page.route(`https://api.themeparks.wiki/**${path}`, async (route) => {
      await mayAnswer;
      await route.fulfill({ headers: { "access-control-allow-origin": "*" }, json });
    });
  const onBothDays = (type: string) =>
    ["06", "07"].map((date) => ({
      type,
      description: "Performance Time",
      openingTime: `2030-01-${date}T12:00:00+01:00`,
      closingTime: `2030-01-${date}T21:00:00+01:00`,
    }));
  const parentId = PARK_IDS.disneyland;
  await answerWith("/children", {
    children: [
      { id: "a-show", name: "Example Show", entityType: "SHOW", externalId: "P1GS01", parentId },
      { id: "a-restaurant", name: "Example Grill", entityType: "RESTAURANT", parentId },
    ],
  });
  await answerWith("/a-show/schedule", { schedule: onBothDays("INFO") });
  await answerWith("/a-restaurant/schedule", { schedule: onBothDays("OPERATING") });
  await answerWith(`/${RESORT_ID}/schedule`, {
    parks: Object.values(PARK_IDS).map((id) => ({
      id,
      schedule: [...onBothDays("OPERATING"), ...onBothDays("EXTRA_HOURS")],
    })),
  });
  await page.goto("/trip");
  const days = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { level: 2, name: "Your days" }) });
  await expect(days.getByText("Checking park hours")).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  const height = async () => (await days.boundingBox())?.height;
  const before = await height();
  answerFeeds();
  await expect(days.getByText("Parks open 12:00 to 21:00")).toHaveCount(2);
  await expect(days.getByRole("button", { name: "1 show on Sun 6 January" })).toBeVisible();
  const restaurants = days.getByRole("button", { name: "1 restaurant on Mon 7 January" });
  await expect(restaurants).toBeVisible();
  expect(await height()).toBe(before);

  await restaurants.click();
  const popUp = page.getByRole("dialog", { name: "Restaurants" });
  await expect(popUp.getByText("Example Grill")).toBeVisible();
  await expectNoAccessibilityProblems(page);
  await page.keyboard.press("Escape");
  await expect(popUp).toBeHidden();
  await expect(restaurants).toBeFocused();
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
});

test("tapping a date on the trip adds a booking to that day", async ({ page }) => {
  await page.addInitScript(
    (trip) => localStorage.setItem("park-day-planner:trip", trip),
    JSON.stringify({
      ...sampleTrip,
      stage: "own",
      day: "2030-01-06",
      plan: {
        ...sampleTrip.plan,
        dates: { first: "2030-01-06", last: "2030-01-07" },
        bookings: [],
      },
    }),
  );
  await page.goto("/trip");
  const day = page.getByRole("listitem").filter({
    has: page.getByRole("heading", { level: 3, name: "Mon 7 January" }),
  });
  await day.click({ position: { x: 20, y: 20 } });
  const popUp = page.getByRole("dialog", { name: "Add to Mon 7 January" });
  await popUp.getByRole("button", { name: "Table" }).click();
  await expect(popUp.getByRole("heading", { name: "Add a table booking" })).toBeFocused();
  await expectNoAccessibilityProblems(page);
  await choose(page, "Restaurant", "Bistrot Chez Rémy");
  await pickTime(page, "Starts at", "18:30");
  await popUp.getByRole("button", { name: "Save booking" }).click();
  await expect(popUp).toBeHidden();
  await expect(day.getByText("Bistrot Chez Rémy")).toHaveCount(1);
  await expect(day.getByText("18:30")).toBeVisible();
  await expect(day.getByRole("button", { name: "Add to Mon 7 January" })).toBeFocused();
});

test("the chosen hotel shows its badge and a picture that follows dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.addInitScript(
    (trip) => localStorage.setItem("park-day-planner:trip", trip),
    JSON.stringify({
      ...ownTrip,
      plan: { ...ownTrip.plan, dates: { first: TODAY, last: "2030-01-07" } },
    }),
  );
  await page.goto("/trip");
  await page.getByRole("button", { name: "Edit trip" }).click();
  const hotel = page.getByRole("combobox", { name: "Hotel" });
  await hotel.click();
  await expect(page.getByRole("option").locator("img")).toHaveCount(7);
  await page.getByRole("option", { name: "Newport Bay Club" }).click();
  await expect(hotel).toHaveText("Newport Bay Club");
  await expect(hotel.locator("img")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).first().click();
  await expect(page.getByRole("heading", { name: "Newport Bay Club" })).toBeVisible();
  const picture = page.getByRole("img", { name: "Drawing of Newport Bay Club" });
  const loaded = () =>
    picture.evaluate((img: HTMLImageElement) => (img.naturalWidth > 0 ? img.currentSrc : ""));
  await expect.poll(loaded).toContain("newport-bay-day");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(loaded).toContain("newport-bay-night");
  await expectNoAccessibilityProblems(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
});

const places = (page: Page) =>
  page.evaluate(() =>
    [
      "header",
      "header time",
      "header nav li:last-child a",
      "header [aria-label^=Switch]",
      "h1",
    ].map((selector) => {
      const { x, y } = document.querySelector(selector)?.getBoundingClientRect() ?? {};
      return { selector, x, y, height: document.querySelector("header")?.offsetHeight };
    }),
  );

test("live weather and show times arrive without moving the page", { tag: "@both-sizes" }, async ({
  page,
}) => {
  const { promise: feedsMayAnswer, resolve: answerFeeds } = Promise.withResolvers<void>();
  for (const feed of ["https://api.open-meteo.com/**", "https://api.themeparks.wiki/**"])
    await page.route(feed, async (route) => {
      await feedsMayAnswer;
      await route.fallback();
    });
  await page.goto("/app");
  const header = page.getByRole("banner");
  await expect(header.getByText("Checking weather")).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  const before = await places(page);
  answerFeeds();
  await expect(header.getByRole("button", { name: /^Live resort weather/ })).toBeVisible();
  await expect(header.getByRole("button", { name: /^Parade/ })).toBeVisible();
  expect(await places(page)).toEqual(before);
});

test("a second tap on the menu works while the page is still fading", async ({ page }) => {
  await page.goto("/app");
  const middleOf = async (name: string) => {
    const box = await page.getByRole("link", { name, exact: true }).boundingBox();
    if (!box) throw new Error(`${name} is not on screen`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const today = await middleOf("Today");
  const trip = await middleOf("Trip");
  await page.addStyleTag({
    content: "::view-transition-old(root), ::view-transition-new(root) { animation-duration: 20s }",
  });
  await page.mouse.click(today.x, today.y);
  await expect(page).toHaveURL(/today$/);
  await expect.poll(() => page.evaluate(() => document.activeViewTransition !== null)).toBe(true);
  await page.mouse.click(trip.x, trip.y);
  await expect(page.getByRole("heading", { level: 1, name: "Trip" })).toBeVisible();
});

test("every page keeps the scrollbar's space, however short it is", {
  tag: "@desktop-only",
}, async ({ page }) => {
  await page.goto("/rides");
  await expect(page.getByRole("heading", { level: 1, name: "Rides" })).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow-y", "scroll");
});

test("focusing a header control leaves the page where it was", async ({ page }) => {
  await page.goto("/app");
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.getByRole("button", { name: /^Parade/ }).focus();
  await page.getByRole("button", { name: /^Switch to/ }).focus();
  expect(await page.evaluate(() => window.scrollY)).toBe(300);
});

test("changing page fades to the top and leaves the header where it was", {
  tag: "@both-sizes",
}, async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("button", { name: /^Parade/ })).toBeVisible();
  const [, ...headerParts] = (await places(page)).slice(0, -1);
  await page.evaluate(async () => {
    for (const y of [400, 300]) {
      const scrolled = new Promise((done) => {
        window.addEventListener("scroll", done, { once: true });
      });
      window.scrollTo(0, y);
      await scrolled;
    }
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      document.documentElement.dataset.faded = "yes";
      return start(update);
    };
  });
  await transitionsToFinish(page);
  await page.getByRole("link", { name: "Trip", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Trip" })).toBeInViewport();
  await expect(page.locator("html")).toHaveAttribute("data-faded", "yes");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect.poll(async () => (await places(page)).slice(1, -1)).toEqual(headerParts);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Your next stop" })).toBeAttached();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
});

test("how busy the parks are arrives without moving what is below it", async ({ page }) => {
  const { promise: feedMayAnswer, resolve: answerFeed } = Promise.withResolvers<void>();
  const usualRides = [
    ["5d0ce227-7ad0-4402-a95b-6cf56f25a8ec", 30],
    ["852d957c-382e-4afb-bb74-70c9a79055df", 65],
    ["7c5b2c2d-1082-4e5c-b155-dc492db16e6e", 70],
    ["46406e4a-4a02-4d30-89bc-ef1ed63c1ff9", 35],
    ["bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de", 10],
  ];
  await page.route("https://api.themeparks.wiki/**/live", async (route) => {
    await feedMayAnswer;
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        liveData: usualRides.map(([id, waitTime]) => ({
          entityType: "ATTRACTION",
          id,
          name: "Example Ride",
          parkId: "dae968d5-630d-4719-8b06-3d107e944401",
          status: "OPERATING",
          queue: { STANDBY: { waitTime } },
          lastUpdated: new Date(MIDDAY).toISOString(),
        })),
      },
    });
  });
  await page.goto("/app");
  const card = page.locator("section", {
    has: page.getByRole("heading", { name: "Park vibes" }),
  });
  await expect(card.getByText("Reading the live queues")).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  const before = (await card.boundingBox())?.height;
  answerFeed();
  await expect(card.getByText("Busy", { exact: true })).toBeVisible();
  await expect(card.getByText("Indiana Jones and the Temple of Peril")).toBeVisible();
  expect((await card.boundingBox())?.height).toBe(before);
});

test("the day cards show real hours and show times", async ({ page }) => {
  await page.route("https://api.themeparks.wiki/**/live", (route) => {
    const [example] = showsToday().liveData;
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        liveData: [
          { ...example, name: "The Example Show: a Very Long Name", externalId: "P1GS34" },
        ],
      },
    });
  });
  await page.goto("/app");
  const card = (name: string) =>
    page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name }) });
  await expect(card("Park times").getByText(/^Closes in (5 h( 1 min)?|4 h 59 min)$/)).toHaveCount(
    2,
  );
  const link = card("Show times").getByRole("link", { name: /official site$/ });
  await expect(link).toBeVisible();
  const tapHeight = await link.evaluate((element) => {
    element.scrollIntoView({ block: "center" });
    const { left, width, top, height } = element.getBoundingClientRect();
    const middle = top + height / 2;
    const opensLink = (y: number) =>
      element.contains(document.elementFromPoint(left + width / 2, y));
    return Array.from({ length: 80 }, (_, i) => middle - 40 + i).filter(opensLink).length;
  });
  expect(tapHeight).toBeGreaterThanOrEqual(44);
  await expectNoAccessibilityProblems(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
});

test("the next parade and show reach the header, with a credit", async ({ page }) => {
  await page.goto("/app");
  const header = page.getByRole("banner");
  await expect(header.getByRole("button", { name: /^Show \d\d:\d\d$/ })).toBeVisible();
  const parade = header.getByRole("button", { name: /^Parade \d\d:\d\d$/ });
  expect((await parade.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await parade.click();
  const details = page.getByRole("dialog", { name: "Coming up" });
  await expect(details).toContainText("Example Winter Lights Street Parade");
  await expect(details).toHaveCSS("opacity", "1");
  await expectNoAccessibilityProblems(page);
  await page.keyboard.press("Escape");
  await expect(details).toBeHidden();
  await expect(parade).toBeFocused();
});

test("closing times are asked for only as rides come near the screen", async ({ page }) => {
  const asked = new Set<string>();
  page.on("request", (request) => {
    const url = request.url();
    if (url.endsWith("/schedule") && !url.includes(RESORT_ID)) asked.add(url);
  });
  await page.setViewportSize({ width: 412, height: 700 });
  await page.goto("/rides");
  await expect(page.getByText("Ride 23", { exact: true })).toBeAttached();
  await page.getByRole("heading", { name: "Queue times" }).scrollIntoViewIfNeeded();
  await expect.poll(() => asked.size).toBeGreaterThan(0);
  expect(asked.size).toBeLessThan(16);
  for (const ride of await page.getByRole("main").getByRole("listitem").all())
    await ride.scrollIntoViewIfNeeded();
  await expect.poll(() => asked.size).toBe(24);
});

test("closing times arrive without changing the length of the list", async ({ page }) => {
  const { promise: hoursMayAnswer, resolve: answerHours } = Promise.withResolvers<void>();
  await page.route("https://api.themeparks.wiki/v1/entity/*/schedule", async (route) => {
    if (!route.request().url().includes(RESORT_ID)) await hoursMayAnswer;
    await route.fallback();
  });
  await page.goto("/rides");
  await expect(page.getByText("Ride 23", { exact: true })).toBeAttached();
  const length = () => page.getByRole("main").evaluate((main) => main.scrollHeight);
  const before = await length();
  answerHours();
  await expect(page.getByText(/^(Open until|Planned hours end)/).first()).toBeVisible();
  expect(await length()).toBe(before);
});

const expectNoAccessibilityProblems = async (page: Page) => {
  await expect(page.getByText(/^Checking (weather|show times)$/)).toHaveCount(0);
  await expectAccessible(page);
};

const focusOutlinesOutsideTheirControl = async (page: Page) => {
  await page.keyboard.press("Tab");
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a[href], button:not([role=switch])")]
      .filter((control) => {
        control.focus({ preventScroll: true });
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(control);
        const reach = Number.parseFloat(outlineOffset) + Number.parseFloat(outlineWidth);
        return document.activeElement === control && (outlineStyle === "none" || reach > 0);
      })
      .map((control) => control.ariaLabel ?? control.textContent),
  );
};

for (const path of ["/app", "/today", "/rides", "/trip", "/playground", "/about"])
  test(`${path} is accessible, keeps focus outlines whole and fits at 200% text`, {
    tag: "@both-sizes",
  }, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoAccessibilityProblems(page);
    if (path !== "/about") expect(await focusOutlinesOutsideTheirControl(page)).toEqual([]);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await overflow(page)).toBe(0);
  });

test.describe("first visit", () => {
  test.use({ firstVisit: true });
  const dayFromNow = (days: number) =>
    new Date(MIDDAY + days * 86_400_000).toISOString().slice(0, 10);
  const step = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
  const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

  test("Now suggests a ride from the live queues", async ({ page }) => {
    await page.goto("/app");
    await expect(answer(page, "Try Big Thunder Mountain")).toBeVisible();
    await expect(page.getByText("No queue", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/made-up|practice/i)).toHaveCount(0);
    await expectNoAccessibilityProblems(page);
    await button(page, "Other ideas").click();
    await expect(answer(page, "Try Autopia")).toBeFocused();
    await button(page, "Let's go").click();
    await expect(answer(page, "Head to Autopia")).toBeFocused();
    await expect(step(page, "Your next stop")).toBeVisible();
    await expect(page.getByText("In your day", { exact: true })).toBeVisible();
    await expectNoAccessibilityProblems(page);
    await page.reload();
    await expect(answer(page, "Head to Autopia")).toBeVisible();
    await button(page, "Going again").click();
    await expect(answer(page, "Head to Autopia")).toBeFocused();
    await expect(page.getByText("1 done so far")).toBeVisible();
    await button(page, "Done").click();
    await expect(page.getByRole("heading", { level: 2, name: /^Try / })).toBeFocused();
    await expect(page.getByText("2 done so far")).toBeVisible();
    await page.getByRole("link", { name: "Whole day" }).click();
    const wholeDay = page.getByRole("heading", { name: "Your day", exact: true });
    await expect(wholeDay).toBeFocused();
    await expect.poll(async () => (await wholeDay.boundingBox())?.y).toBeLessThan(320);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await overflow(page)).toBe(0);
  });

  test("at lunchtime one tap swaps food for a ride, and it stays that way", {
    tag: "@both-sizes",
  }, async ({ page }) => {
    const caseys = "d5c26c67-691b-4250-985f-fdda5e5ac233";
    const headers = { "access-control-allow-origin": "*" };
    await page.route("https://api.themeparks.wiki/**/children", (route) =>
      route.fulfill({
        headers,
        json: {
          children: [
            {
              id: caseys,
              name: "Example Corner",
              entityType: "RESTAURANT",
              parentId: PARK_IDS.disneyland,
            },
          ],
        },
      }),
    );
    await page.route(`https://api.themeparks.wiki/**/${caseys}/schedule`, (route) =>
      route.fulfill({ headers, json: { schedule: parkSchedule(OPEN).parks[0]?.schedule } }),
    );
    await page.goto("/app");
    await expect(answer(page, "Lunch at Example Corner")).toBeVisible();
    await expectNoAccessibilityProblems(page);
    expect(await focusOutlinesOutsideTheirControl(page)).toEqual([]);
    await page.getByRole("button", { name: /^Not hungry\? Ride instead Big Thunder/ }).click();
    await expect(answer(page, "Try Big Thunder Mountain")).toBeFocused();
    await page.reload();
    await expect(answer(page, "Try Big Thunder Mountain")).toBeVisible();
    await page.getByRole("button", { name: /^Hungry\? Eat instead Example Corner/ }).click();
    await expect(answer(page, "Lunch at Example Corner")).toBeFocused();
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await overflow(page)).toBe(0);
    const card = page.getByRole("region", { name: "Lunch at Example Corner" });
    expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });

  const addTrip = async (page: Page) => {
    await page.goto("/trip");
    await button(page, "Add a trip").click();
    await expect(step(page, "When are you going?")).toBeVisible();
  };

  test("setup is accessible and fits at normal and 200% text", async ({ page }) => {
    const check = async () => {
      await page.evaluate(() => scrollTo(0, 0));
      await expectNoAccessibilityProblems(page);
      const largeText = await page.addStyleTag({ content: "html { font-size: 200% }" });
      expect(await overflow(page)).toBe(0);
      await largeText.evaluate((style) => style.parentNode?.removeChild(style));
    };
    await page.emulateMedia({ reducedMotion: "reduce" });
    await addTrip(page);
    await button(page, "Next").click();
    await expect(page.getByText("Choose the days you arrive and leave.")).toBeVisible();
    await check();
    await page.getByLabel("Arrive", { exact: true }).fill(dayFromNow(20));
    await page.getByLabel("Leave", { exact: true }).fill(dayFromNow(22));
    await button(page, "Next").click();
    await expect(step(page, "Who's going?")).toBeFocused();
    await button(page, "Increase Children").click();
    await check();
    await button(page, "Next").click();
    await expect(step(page, "Hotel and tickets")).toBeFocused();
    await check();
    await button(page, "Next").click();
    await expect(step(page, "Anything booked?")).toBeFocused();
    await check();
    await button(page, "Table").click();
    await choose(page, "Restaurant", "Somewhere else");
    await check();
    await page.getByLabel("Name").fill("Example Bistro");
    await choose(page, "Where", "Fantasyland");
    await pickTime(page, "Starts at", "12:30");
    await button(page, "Save booking").click();
    await button(page, "See my plan").click();
    await page.getByRole("link", { name: "Now", exact: true }).click();
    await expect(page.getByText("20 days until you arrive")).toBeVisible();
  });

  test("the step stays in the header once its title scrolls away", async ({ page }) => {
    await addTrip(page);
    const header = page.getByRole("banner");
    const pinned = header.getByText("When are you going?");
    await expect(pinned.locator("..")).toHaveCSS("opacity", "0");
    await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: 600 });
    await page.mouse.wheel(0, 200);
    await expect(pinned.locator("..")).toHaveCSS("opacity", "1");
    await expect(pinned).toBeInViewport();
  });

  test("clicking a date or list opens an accessible picker", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await addTrip(page);
    const arrive = page.getByLabel("Arrive", { exact: true });
    await arrive.click();
    const calendar = page.getByRole("dialog");
    await expect(calendar).toHaveCSS("opacity", "1");
    await calendar.locator('[aria-current="date"]').click();
    await expect(calendar).toBeVisible();
    await button(page, "Next month").click();
    await calendar.locator("[data-value]:not([data-outside])").first().click();
    await expect(calendar).toBeHidden();
    for (const end of ["Arrive", "Leave"])
      await expect(page.getByLabel(end, { exact: true })).toHaveValue(/^\d\d\/\d\d\/\d{4}$/);
    await arrive.click();
    await expect(calendar).toHaveCSS("opacity", "1");
    await expectNoAccessibilityProblems(page);
    await page.keyboard.press("Escape");
    await expect(calendar).toBeHidden();
    await button(page, "Next").click();
    await button(page, "Next").click();
    await page.getByRole("combobox", { name: "Hotel" }).click();
    await expect(page.locator('[data-slot="select-content"]')).toHaveCSS("opacity", "1");
    await expectNoAccessibilityProblems(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("combobox", { name: "Hotel" })).toBeFocused();
  });

  test("the calendar counts days and nights while choosing dates", async ({ page }) => {
    await addTrip(page);
    const arrive = page.getByLabel("Arrive", { exact: true });
    await arrive.click();
    const calendar = page.getByRole("dialog");
    await button(page, "Next month").click();
    const days = calendar.locator("[data-value]:not([data-outside])");
    await days.nth(5).click();
    await expect(calendar.getByText("Now choose the day you leave.")).toBeVisible();
    await days.nth(8).hover();
    await expect(calendar.getByText("4 days, 3 nights")).toBeVisible();
    await days.nth(8).click();
    await expect(calendar).toBeHidden();
    await expect(page.getByText("4 days, 3 nights")).toBeVisible();

    await arrive.click();
    await expect(calendar.getByText("4 days, 3 nights")).toBeVisible();
    await days.nth(5).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await expect(calendar.getByText("2 days, 1 night")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calendar.getByText("4 days, 3 nights")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calendar).toBeHidden();
  });

  test("the browser's back button returns to the previous question", async ({ page }) => {
    await addTrip(page);
    await page.getByLabel("Arrive", { exact: true }).fill(dayFromNow(1));
    await page.getByLabel("Leave", { exact: true }).fill(dayFromNow(2));
    await button(page, "Next").click();
    await expect(step(page, "Who's going?")).toBeVisible();
    await page.goBack();
    await expect(page.getByLabel("Arrive", { exact: true })).toHaveValue(
      dayFromNow(1).split("-").reverse().join("/"),
    );
  });

  test("refreshing the page leaves the title alone", async ({ page }) => {
    await addTrip(page);
    await page.getByLabel("Arrive", { exact: true }).fill(dayFromNow(1));
    await page.getByLabel("Leave", { exact: true }).fill(dayFromNow(1));
    await button(page, "Next").press("Enter");
    await expect(step(page, "Who's going?")).toBeFocused();
    await expect(step(page, "Who's going?")).toHaveCSS("outline-style", "none");
    await page.reload();
    await expect(step(page, "Who's going?")).toBeVisible();
    await expect(step(page, "Who's going?")).not.toBeFocused({ timeout: 1000 });

    await button(page, "Skip").press("Enter");
    const title = step(page, "Trip");
    await expect(title).toBeFocused();
    await expect(title).toHaveCSS("outline-style", "none");
    await page.reload();
    await expect(title).toBeVisible();
    await expect(title).not.toBeFocused({ timeout: 1000 });
  });

  test("deleting a trip asks first, then offers to add one", async ({ page }) => {
    await addTrip(page);
    await page.getByLabel("Arrive", { exact: true }).fill(dayFromNow(1));
    await page.getByLabel("Leave", { exact: true }).fill(dayFromNow(1));
    await button(page, "Next").click();
    await button(page, "Skip").click();
    await button(page, "Delete this trip").click();
    await expectNoAccessibilityProblems(page);
    await button(page, "Cancel").click();
    await expect(button(page, "Delete this trip")).toBeFocused();
    await button(page, "Delete this trip").click();
    await button(page, "Delete").click();
    await expect(button(page, "Add a trip")).toBeVisible();
    await expect(step(page, "Trip")).toBeFocused();
  });

  test("a half-added trip is only dropped after asking", async ({ page }) => {
    await addTrip(page);
    await page.getByLabel("Arrive", { exact: true }).fill(dayFromNow(1));
    await page.getByLabel("Leave", { exact: true }).fill(dayFromNow(1));
    await button(page, "Next").click();
    await expect(step(page, "Who's going?")).toBeVisible();
    await page.goto("/trip");
    await button(page, "Don't add it").click();
    await expectNoAccessibilityProblems(page);
    await button(page, "Cancel").click();
    await expect(button(page, "Don't add it")).toBeFocused();
    await button(page, "Don't add it").click();
    await button(page, "Remove it").click();
    await expect(page.getByRole("heading", { name: "No trip yet" })).toBeVisible();
    await expect(step(page, "Trip")).toBeFocused();
  });
});

test(
  "the unofficial notice clears the tabs and leads to the About page",
  { tag: "@both-sizes" },
  async ({ page }, { project }) => {
    await page.goto("/app");
    await expect(
      page.getByText("Unofficial fan project. Not affiliated with Disney."),
    ).toBeVisible();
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
  },
);

test("the park tickets stay in reach down the ride list, and a new park starts at its top", async ({
  page,
}) => {
  await page.goto("/rides");
  const ticket = page.getByRole("button", { name: "Adventure World" });
  const heading = page.getByRole("heading", { name: "Queue times" });
  await expect(ticket).toBeVisible();
  await expect(page.getByRole("heading", { name: "About this list" })).toBeVisible();
  const pageLength = () => page.evaluate(() => document.documentElement.scrollHeight);
  const lengthAtTop = await pageLength();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(heading).not.toBeInViewport();
  await expect(ticket.getByText("Adventure", { exact: true })).toBeVisible();
  expect(await pageLength()).toBe(lengthAtTop);
  await ticket.tap();
  await expect(ticket).toHaveAttribute("aria-pressed", "true");
  const gapBetween = async () => {
    const [bar, title] = [await ticket.boundingBox(), await heading.boundingBox()];
    return bar && title ? title.y - bar.y - bar.height : Number.NaN;
  };
  await expect.poll(gapBetween).toBeGreaterThan(0);
  await expect(heading).toBeInViewport({ ratio: 1 });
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

test("the desktop menu marks the current page and scrolls without a jump", {
  tag: "@desktop-only",
}, async ({ page }) => {
  await page.goto("/rides");
  const header = page.getByRole("banner");
  const link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Rides" });
  const layout = () =>
    page.evaluate(() => ({
      page: document.documentElement.scrollHeight,
      header: document.querySelector("header")?.offsetHeight,
      heading: (document.querySelector("h1")?.getBoundingClientRect().top ?? 0) + scrollY,
    }));
  const mark = () => link.evaluate((tab) => getComputedStyle(tab, "::after").backgroundImage);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await mark()).toBe("none");
  await page.emulateMedia({ colorScheme: "light" });
  expect(await mark()).toContain("svg");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const atTop = await layout();
  await page.mouse.wheel(0, 300);
  await expect(header).toHaveAttribute("data-scrolled", "true");
  await expectNoAccessibilityProblems(page);
  expect(await layout()).toEqual(atTop);
});

test("the time and weather slide away on a phone, and nothing jumps", async ({ page }) => {
  await page.goto("/today");
  const header = page.getByRole("banner");
  const bottom = () =>
    header.evaluate((element) => Math.round(element.getBoundingClientRect().bottom));
  const heading = page.getByRole("heading", { level: 1 });
  const headingTop = () =>
    heading.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
  const covers = (name: RegExp) =>
    header.getByText(name).evaluate((element) => {
      const { left, top, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(left + 2, top + height / 2));
    });
  const opened = await bottom();
  const headingStart = await headingTop();
  await expect.poll(() => covers(/^Paris time/)).toBe(true);

  await page.mouse.wheel(0, 300);
  await expect.poll(bottom).toBe(opened - 44);
  expect(await covers(/^Paris time/)).toBe(false);
  expect(await covers(/^Park Day Planner$/)).toBe(true);
  expect(await headingTop()).toBeCloseTo(headingStart, 0);

  await header.getByRole("button", { name: /^Switch to/ }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect.poll(bottom).toBe(opened);

  await page.mouse.wheel(0, -300);
  await expect.poll(bottom).toBe(opened);
});

test("nothing shows through the header on the way back to the top", {
  tag: "@desktop-only",
}, async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/app");
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(page.getByRole("banner")).toHaveAttribute("data-scrolled", "true");
  await transitionsToFinish(page);
  const covered = await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const bottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    return document.elementFromPoint(window.innerWidth / 2, bottom - 2)?.closest("header") !== null;
  });
  expect(covered).toBe(true);
});

test("the desktop menu underlines the current page in high contrast", {
  tag: "@desktop-only",
}, async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/rides");
  const menu = page.getByRole("navigation", { name: "Main" });
  await expect(menu.getByRole("link", { name: "Rides" })).toHaveCSS(
    "text-decoration-line",
    "underline",
  );
  await expect(menu.getByRole("link", { name: "Trip" })).toHaveCSS("text-decoration-line", "none");
});

test("a phone held sideways keeps the tabs at the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 932, height: 430 });
  await page.goto("/app");
  const nav = await page.getByRole("navigation", { name: "Main" }).boundingBox();
  expect(nav && nav.y + nav.height).toBe(430 - 16);
});

test("the phone tabs shrink to the current one on the way down and return on the way up", async ({
  page,
}) => {
  await page.goto("/rides");
  await expect(page.getByText("Ride 23", { exact: true })).toBeAttached();
  const nav = page.getByRole("navigation", { name: "Main" });
  const width = async () => (await nav.boundingBox())?.width;
  const scrollTo = (y: number) => page.evaluate((top) => window.scrollTo(0, top), y);
  const full = await width();
  const rides = nav.getByRole("link", { name: "Rides" });
  const today = nav.getByRole("link", { name: "Today" });

  await scrollTo(400);
  await expect.poll(width).toBe(124);
  await expect(rides).toBeInViewport();
  await expectNoAccessibilityProblems(page);
  await scrollTo(300);
  await expect.poll(width).toBe(full);

  await scrollTo(600);
  await expect.poll(width).toBe(124);
  await rides.click();
  await expect.poll(width).toBe(full);
  expect(await page.evaluate(() => window.scrollY)).toBe(600);

  await scrollTo(800);
  await expect.poll(width).toBe(124);
  await rides.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(nav.getByRole("button", { name: "Add to your day" })).toBeFocused();
  await expect.poll(width).toBe(full);
  await page.keyboard.press("Shift+Tab");
  await expect(today).toBeFocused();
  await today.press("Enter");
  await expect(page).toHaveURL(/today$/);

  await page.goto("/rides");
  await expect(page.getByText("Ride 23", { exact: true })).toBeAttached();
  await scrollTo(100_000);
  await expect.poll(width).toBe(full);
});

test("the phone tabs stay in one row while they shrink and return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/rides");
  await expect(page.getByText("Ride 23", { exact: true })).toBeAttached();
  const nav = page.getByRole("navigation", { name: "Main" });
  const resting = await nav.evaluate((bar) => bar.clientHeight);
  const heightsWhileScrollingTo = (y: number) =>
    nav.evaluate(async (bar, top) => {
      const resized = new Promise<void>((done) => {
        bar.addEventListener("transitionend", (event) => {
          if (!(event instanceof TransitionEvent)) return;
          if (event.target === bar && event.propertyName === "width") done();
        });
      });
      const heights = new Set<number>();
      let watching = true;
      const watch = () => {
        heights.add(bar.clientHeight);
        if (watching) requestAnimationFrame(watch);
      };
      window.scrollTo(0, top);
      watch();
      await resized;
      watching = false;
      return [...heights];
    }, y);

  expect(await heightsWhileScrollingTo(600)).toEqual([resting]);
  expect(await heightsWhileScrollingTo(400)).toEqual([resting]);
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
  await page.getByRole("button", { name: "Pause animations" }).click();
  await expect.poll(moving).toBe(false);
  for (const visitor of [".duel", ".carpet", ".shooting-star", ".firework-encore"])
    await expect(page.locator(visitor).first()).toHaveCSS("display", "none");
  await page.getByRole("button", { name: "Play animations" }).click();
  await expect.poll(moving).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(moving).toBe(false);
  await expect(page.getByRole("button", { name: "Pause animations" })).toBeHidden();
});

test.describe("light and dark", () => {
  const to = (page: Page, mode: "light" | "dark") =>
    page.getByRole("button", { name: `Switch to ${mode} mode` });
  const background = (page: Page) =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [paper, night] = ["rgb(248, 244, 255)", "rgb(13, 16, 48)"];

  test("the switch is remembered", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.goto("/app");
    expect(await background(page)).toBe(paper);
    await to(page, "dark").focus();
    await page.keyboard.press("Enter");
    await expect(to(page, "light")).toBeFocused();
    await expect(page.locator(".turn")).toHaveCount(1);
    expect(await background(page)).toBe(night);
    await expect(page.locator(".moon")).toHaveCSS("opacity", "1");
    await expect(page.locator(".turn")).toHaveCount(0);
    await page.reload();
    await expect(to(page, "light")).toBeVisible();
    expect(await background(page)).toBe(night);
    await to(page, "light").click();
    await expect(to(page, "dark")).toBeVisible();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(to(page, "light")).toBeVisible();
    expect(await background(page)).toBe(night);
  });

  test("light can be chosen on a dark device", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/today");
    await to(page, "light").click();
    expect(await background(page)).toBe(paper);
    await expect(page.locator(".moon")).toHaveCSS("opacity", "0");
  });

  test("quick repeat presses settle on the last choice", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.goto("/app");
    await to(page, "dark").press("Enter");
    await to(page, "light").press("Enter");
    await to(page, "dark").press("Enter");
    await expect(page.locator(".turn")).toHaveCount(0);
    await expect(to(page, "light")).toBeVisible();
    expect(await background(page)).toBe(night);
  });

  test("pausing the stars also skips the transition", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.goto("/app");
    await page.getByRole("button", { name: "Pause animations" }).click();
    await to(page, "dark").click();
    expect(await background(page)).toBe(night);
    await expect(page.locator(".turn")).toHaveCount(0);
  });
});

test("times and badges stay level with their names at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/rides");
  await expect(page.getByText("Ride 23", { exact: true })).toBeVisible();
  const drops = await page
    .getByRole("main")
    .getByRole("listitem")
    .evaluateAll((rows) =>
      rows.map(({ children: [name, aside] }) =>
        name && aside ? aside.getBoundingClientRect().top - name.getBoundingClientRect().top : null,
      ),
    );
  expect(drops.length).toBeGreaterThan(0);
  expect(new Set(drops)).toEqual(new Set([0]));
});

test("restaurants fold open by land and fit a small phone at 200% text", async ({ page }) => {
  const restaurants = [
    ["d5c26c67-691b-4250-985f-fdda5e5ac233", "Example Corner with an Unusually Long Name"],
    ["2683a803-03c4-48b6-9bbd-a7298400a675", "Example Café"],
  ];
  const headers = { "access-control-allow-origin": "*" };
  await page.route("https://api.themeparks.wiki/**/children", (route) =>
    route.fulfill({
      headers,
      json: {
        children: restaurants.map(([id, name]) => ({
          id,
          name,
          entityType: "RESTAURANT",
          parentId: PARK_IDS.disneyland,
        })),
      },
    }),
  );
  await page.route("https://api.themeparks.wiki/**/live", (route) =>
    route.fulfill({
      headers,
      json: {
        liveData: [{ id: restaurants[0]?.[0], entityType: "RESTAURANT", status: "REFURBISHMENT" }],
      },
    }),
  );
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/today");
  const later = page.getByRole("button", { name: /^Discoveryland/ });
  await expect(page.getByRole("button", { name: /^Main Street/ })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(page.getByText("Example Café")).toHaveCount(0);
  await later.press("Enter");
  await expect(page.getByText("Example Café")).toBeVisible();
  await expect(later).toBeFocused();
  await expect(page.getByText("Being refurbished")).toBeVisible();
  await expectNoAccessibilityProblems(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
  const seeMenu = page.getByRole("button", { name: /^Example Café/ });
  await seeMenu.press("Enter");
  const menu = page.getByRole("dialog", { name: "Example Café" });
  await expect(menu.getByRole("heading", { name: /^Set menus?$/ })).toBeVisible();
  await expectNoAccessibilityProblems(page);
  expect(await menu.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(seeMenu).toBeFocused();
});

test("hotel restaurants fold open by hotel and fit a small phone at 200% text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/today");
  await page.getByRole("button", { name: /^Disney hotels/ }).press("Enter");
  await page.getByRole("button", { name: /^Hotel Cheyenne/ }).press("Enter");
  await expect(page.getByText("Chuck Wagon Café")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hotel Cheyenne/ })).toHaveCSS(
    "outline-offset",
    "-3px",
  );
  await expectNoAccessibilityProblems(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await overflow(page)).toBe(0);
  const seeMenu = page.getByRole("button", { name: /^Chuck Wagon Café/ });
  await seeMenu.press("Enter");
  const menu = page.getByRole("dialog", { name: "Chuck Wagon Café" });
  await expect
    .poll(() =>
      page.evaluate(() =>
        ["Playfair Display", "Source Serif 4"].map((name) =>
          [...document.fonts].some(
            ({ family, status }) => family.includes(name) && status === "loaded",
          ),
        ),
      ),
    )
    .toEqual([true, true]);
  await expect(menu.getByRole("heading", { name: /^Set menus?$/ })).toBeVisible();
  await expectNoAccessibilityProblems(page);
  const sideways = () => menu.evaluate((box) => box.scrollWidth - box.clientWidth);
  expect(await sideways()).toBe(0);
  await menu.evaluate((box) => box.scrollTo(0, box.scrollHeight));
  await expect(menu).toHaveCSS("scrollbar-gutter", "stable");
  const children = menu.getByRole("tab", { name: "Children" });
  expect(
    await children.evaluate((tab) => {
      const text = document.createRange();
      text.selectNodeContents(tab.lastChild ?? tab);
      return text.getClientRects().length;
    }),
  ).toBe(1);
  const widthBefore = (await children.boundingBox())?.width;
  await children.click();
  expect((await children.boundingBox())?.width).toBe(widthBefore);
  await expect(menu.getByRole("tabpanel", { name: "Children" })).toBeVisible();
  await expect(menu.getByText("Adult buffet")).toBeHidden();
  expect(await menu.evaluate((box) => box.scrollTop)).toBe(0);
  await expectNoAccessibilityProblems(page);
  expect(await sideways()).toBe(0);
});

test("a hover fades in and out, but a theme change is never left behind", {
  tag: "@desktop-only",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/today");
  const link = page.getByRole("navigation", { name: "On this page" }).getByRole("link").last();
  const fades = () =>
    link.evaluate((element) =>
      element
        .getAnimations()
        .flatMap((motion) =>
          motion instanceof CSSTransition && motion.transitionProperty === "background-color"
            ? [motion.effect?.getTiming().duration]
            : [],
        ),
    );
  await link.hover();
  expect(await fades()).toEqual([160]);
  await transitionsToFinish(page);
  await page.mouse.move(0, 0);
  expect(await fades()).toEqual([300]);
  await transitionsToFinish(page);
  await page.getByRole("button", { name: /^Switch to dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-turn", "dark");
  expect(await fades()).toEqual([]);
});

test.describe("Today on a wide screen", { tag: "@desktop-only" }, () => {
  const menuOf = (page: Page) => page.getByRole("navigation", { name: "On this page" });

  test("fits a narrow window and 200% text", async ({ page }) => {
    await page.goto("/today");
    await expect(menuOf(page)).toBeVisible();
    await page.setViewportSize({ width: 768, height: 800 });
    expect(await overflow(page)).toBe(0);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await overflow(page)).toBe(0);
  });

  test("the side menu jumps to a part and marks it", async ({ page, context }) => {
    await page.goto("/today");
    const menu = menuOf(page);
    for (const [link, title] of [
      ["Restaurants", "Restaurants"],
      ["Shows", "Show times"],
    ] as const) {
      await menu.getByRole("link", { name: link }).click();
      await expect(page.getByRole("heading", { name: title })).toBeFocused();
      await expect(page.getByRole("heading", { name: title })).toBeInViewport();
      await expect(menu.locator('[aria-current="location"]')).toContainText(link);
    }
    await expect(page).toHaveURL(/\/today#shows$/);
    const newTab = context.waitForEvent("page");
    await menu.getByRole("link", { name: "Restaurants" }).click({ modifiers: ["ControlOrMeta"] });
    await expect(await newTab).toHaveURL(/\/today#restaurants$/);
    await expect(page).toHaveURL(/\/today#shows$/);
  });
});

test.describe("Today on a phone", () => {
  test("the jump bar reaches each list and stays in view", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/today");
    const bar = page.getByRole("navigation", { name: "On this page" });
    const links = bar.getByRole("link");
    const topOf = async (target: ReturnType<Page["locator"]>) =>
      (await target.boundingBox())?.y ?? Number.NaN;
    await expect(links).toHaveText([/Shows/, /Restaurants/]);
    expect(await topOf(links.first())).toBe(await topOf(links.last()));
    const tickets = page.getByRole("group", { name: "Park" }).getByRole("button");
    await expect(tickets).toHaveCount(3);
    const tops = await tickets.evaluateAll((all) =>
      all.map((ticket) => ticket.getBoundingClientRect().top),
    );
    expect(new Set(tops).size).toBe(1);
    for (const [link, title] of [
      ["Restaurants", "Restaurants"],
      ["Shows", "Show times"],
    ] as const) {
      await bar.getByRole("link", { name: link }).tap();
      const heading = page.getByRole("heading", { name: title });
      await expect(heading).toBeFocused();
      await expect(bar.locator('[aria-current="location"]')).toContainText(link);
      await expect
        .poll(async () => {
          const box = await bar.boundingBox();
          return box ? (await topOf(heading)) - box.y - box.height : Number.NaN;
        })
        .toBeGreaterThanOrEqual(0);
      await expect(heading).toBeInViewport({ ratio: 1 });
    }
  });

  test("the jump bar sits right below a header that has grown", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 820 });
    await page.goto("/today");
    await page.addStyleTag({ content: "html { font-size: 140% }" });
    const bar = page.getByRole("navigation", { name: "On this page" });
    await bar.getByRole("link", { name: "Restaurants" }).tap();
    await expect(page.getByRole("heading", { name: "Restaurants" })).toBeInViewport({ ratio: 1 });
    const edges = () =>
      page.evaluate(() => {
        const header = document.querySelector("header")?.getBoundingClientRect().bottom;
        const nav = document.querySelector("nav.pinned-bar")?.getBoundingClientRect().top;
        return Math.abs((header ?? 0) - (nav ?? 1000));
      });
    await expect.poll(edges).toBeLessThan(2);
  });
});
