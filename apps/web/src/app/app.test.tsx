import { formatDay, parisTimeToInstant } from "@planner/planning-engine";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { forgetAccount } from "@/features/auth/state/account.ts";
import { AddSuggested } from "@/features/day-plan/components/day-adding.tsx";
import { type Addable, myDay, newEntry, type When } from "@/features/day-plan/state/my-day.ts";
import { wishes } from "@/features/day-plan/state/wishes.ts";
import { favourites } from "@/features/rides/state/favourites.ts";
import { loadDeviceTrips } from "@/features/trips/state/device-trips.ts";
import { TripProvider } from "@/features/trips/state/trip-context.tsx";
import { newTrip, sampleTrip } from "@/features/trips/utils/trip.ts";
import { loadTrip, saveTrip } from "@/features/trips/utils/trip-storage.ts";
import { PARK_HOURS_URL } from "@/services/themeparks/park-hours.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { App } from "./app.tsx";
import { everyScreenReady } from "./routes.tsx";
import { homeScreen } from "./state/home-screen.ts";

beforeAll(async () => {
  // Warm the lazy interaction modules as well as routes; the tests exercise their behaviour, not Vite transform time.
  const [screens] = await Promise.all([
    everyScreenReady(),
    import("@/features/day-plan/components/time-choice.tsx"),
    import("@/features/day-plan/components/entry-editor.tsx"),
    import("@/features/day-plan/components/quick-add-list.tsx"),
  ]);
  expect(screens.every(Boolean)).toBe(true);
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
}, 30_000);

beforeEach(() => {
  forgetAccount();
  saveTrip(sampleTrip);
});

const open = (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return userEvent.setup();
};
type User = ReturnType<typeof userEvent.setup>;
const choose = async (user: User, field: string, option: string) => {
  await user.click(screen.getByRole("combobox", { name: field }));
  await user.click(await screen.findByRole("option", { name: option, hidden: true }));
};
const pickPartOfTime = async (user: User, field: string, part: string, option: string) => {
  const box = within(screen.getByRole("group", { name: field }));
  await user.click(box.getByRole("combobox", { name: part }));
  const list = within(await screen.findByRole("group", { name: part, hidden: true }));
  await user.click(list.getByRole("option", { name: option, hidden: true }));
};
const pickTime = async (user: User, field: string, time: string) => {
  const [hour = "", minutes = ""] = time.split(":");
  await pickPartOfTime(user, field, "Hour", hour);
  await pickPartOfTime(user, field, "Minutes", minutes);
};
const editTrip = (user: User) => user.click(screen.getByRole("button", { name: "Edit trip" }));
const pressDone = (user: User) =>
  user.click(screen.getAllByRole("button", { name: "Done" })[0] as HTMLElement);
const answer = (name: string | RegExp) => screen.findByRole("heading", { level: 2, name });

describe("Stars", () => {
  it("can be paused, and stay paused on the next visit", async () => {
    const user = open("/app");
    await user.click(await screen.findByRole("button", { name: "Pause animations" }));
    expect(screen.getByRole("button", { name: "Play animations" })).toBeVisible();
    cleanup();
    open("/today");
    expect(await screen.findByRole("button", { name: "Play animations" })).toBeVisible();
  });
});

describe("Add to home screen", () => {
  const press = async () => {
    const user = open("/app");
    await user.click(await screen.findByRole("button", { name: "Add to home screen" }));
    return user;
  };

  it("asks the browser once it offers, then falls back to the steps", async () => {
    homeScreen.listen();
    const prompt = vi.fn(() => Promise.resolve());
    const offer = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt });
    window.dispatchEvent(offer);
    expect(offer.defaultPrevented).toBe(true);

    const user = await press();
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Add to home screen" }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(await screen.findByRole("dialog", { hidden: true })).toBeInTheDocument();
  });

  it("copies the app's address from the steps", async () => {
    const user = await press();
    await user.click(await screen.findByRole("button", { name: "Copy link", hidden: true }));
    expect(await screen.findByText("Link copied")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(`${location.origin}/app`);
  });
});

describe("Paris time", () => {
  it("shows the real time in Paris", () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 6, 5, 14, 54), toFake: ["Date"] });
    open("/app");
    vi.useRealTimers();
    expect(within(screen.getByRole("banner")).getByText("16:54")).toBeVisible();
  });
});

describe("Live weather", () => {
  const header = () => within(screen.getByRole("banner"));

  it("shows the weather at the resort", async () => {
    const time = Math.floor(Date.now() / 1000);
    const current = { time, temperature_2m: -0.4, weather_code: 0, is_day: 0 };
    vi.stubGlobal("fetch", async () => Response.json({ current }));
    open("/app");
    expect(await header().findByRole("button", { name: /0°C clear/ })).toBeVisible();
  });

  it("says so when the weather cannot be fetched", async () => {
    open("/app");
    expect(await header().findByText("Weather unknown")).toBeVisible();
  });
});

describe("Next parade and show", () => {
  const header = () => screen.getByRole("banner");

  it("opens only the parade from the parade time, and only the next three shows from the show time", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 6, 5, 14, 54), toFake: ["Date"] });
    const listing = (name: string, externalId: string, time: string) => ({
      entityType: "SHOW",
      name,
      externalId,
      parkId: "dae968d5-630d-4719-8b06-3d107e944401",
      status: "OPERATING",
      showtimes: [{ startTime: `2030-07-05T${time}:00+02:00` }],
    });
    const liveData = [
      listing("Example Parade", "P1GS01", "17:30"),
      listing("Example Musical", "P1GS02", "18:05"),
      listing("Example Concert", "P1GS03", "18:30"),
      listing("Example Musical", "P1GS02", "19:05"),
      listing("Example Late Show", "P1GS04", "20:00"),
    ];
    vi.stubGlobal("fetch", async () => Response.json({ liveData }));
    open("/app");
    const parade = await within(header()).findByRole("button", { name: "Parade 17:30" });
    const show = within(header()).getByRole("button", { name: "Show 18:05" });
    expect(header()).not.toHaveTextContent("lunch");
    fireEvent.click(parade);
    const parades = await screen.findByRole("dialog", { hidden: true });
    expect(parades).toHaveTextContent("17:30Example ParadeParade, in 36 min, Disneyland Park");
    expect(parades).not.toHaveTextContent("Example Musical");
    fireEvent.click(parade);
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).toBeNull());
    fireEvent.click(show);
    const shows = await screen.findByRole("dialog", { hidden: true });
    expect(shows).toHaveTextContent("18:05Example MusicalShow, in 1 h 11 min, Disneyland Park");
    expect(within(shows).getAllByRole("listitem", { hidden: true })).toHaveLength(3);
    expect(shows).toHaveTextContent("18:30Example Concert");
    expect(shows).toHaveTextContent("19:05Example Musical");
    expect(shows).not.toHaveTextContent("Example Parade");
    vi.setSystemTime(Date.UTC(2030, 6, 5, 16, 0));
    cleanup();
    open("/app");
    fireEvent.click(await within(header()).findByRole("button", { name: "Show 18:05" }));
    expect(await screen.findByRole("dialog", { hidden: true })).toHaveTextContent(
      "No more parades listed today.",
    );
    vi.useRealTimers();
  });

  it("shows fireworks as fireworks once the shows and parades are done", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 6, 5, 18, 0), toFake: ["Date"] });
    const listing = (name: string, externalId: string, time: string) => ({
      entityType: "SHOW",
      name,
      externalId,
      parkId: "dae968d5-630d-4719-8b06-3d107e944401",
      status: "OPERATING",
      showtimes: [{ startTime: `2030-07-05T${time}:00+02:00` }],
    });
    const nights = [
      listing("Example Lake Lights", "P2DS00", "22:50"),
      listing("Example Castle Lights", "P1GS99", "23:00"),
    ];
    const lateShow = listing("Example Late Show", "P1GS00", "21:00");
    vi.stubGlobal("fetch", async () => Response.json({ liveData: [...nights, lateShow] }));
    open("/app");
    expect(await within(header()).findByRole("button", { name: "Show 21:00" })).toBeVisible();
    expect(within(header()).queryByRole("button", { name: /Fireworks/ })).toBeNull();
    cleanup();
    resortLive.forget();
    vi.stubGlobal("fetch", async () => Response.json({ liveData: nights }));
    open("/app");
    fireEvent.click(await within(header()).findByRole("button", { name: "Fireworks 22:50" }));
    const popover = await screen.findByRole("dialog", { hidden: true });
    expect(popover).toHaveTextContent("Fireworks, in 2 h 50 min");
    expect(popover).toHaveTextContent("23:00Example Castle Lights");
    vi.useRealTimers();
  });

  it("says so when the times cannot be fetched", async () => {
    open("/app");
    expect(await within(header()).findByText("Show times unknown")).toBeVisible();
  });
});

describe("Now", () => {
  it("admits when it has nothing to go on, rather than making something up", async () => {
    open("/app");
    await answer("What’s on in the parks");
    expect(screen.getByText(/so there is no suggestion/)).toBeVisible();
    expect(screen.getByText(/Not affiliated with Disney/)).toBeVisible();
  });

  it("shows the rest of the day under the answer", async () => {
    open("/app");
    await answer("The rest of your day");
    for (const name of ["Park times", "Show times"]) await answer(name);
  });
});

describe("The rest of the day", () => {
  const card = (name: string) => {
    const section = screen.getByRole("heading", { name }).closest("section");
    if (!section) throw new Error(`No ${name} card`);
    return section;
  };
  const DISNEYLAND = "dae968d5-630d-4719-8b06-3d107e944401";
  const stubFeeds = (answers: Record<string, unknown>) =>
    vi.stubGlobal("fetch", async (url: string) => {
      const key = Object.keys(answers).find((end) => url.endsWith(end));
      if (!key) throw new Error("Tests have no network");
      return Response.json(answers[key]);
    });
  const hours = (date: string) => ({
    parks: [
      {
        id: DISNEYLAND,
        schedule: [
          {
            type: "OPERATING",
            openingTime: `${date}T09:30:00+02:00`,
            closingTime: `${date}T22:00:00+02:00`,
          },
        ],
      },
    ],
  });
  const atFourInTheAfternoon = () =>
    vi.useFakeTimers({ now: Date.UTC(2030, 6, 5, 14, 0), toFake: ["Date"] });

  it("counts today's real hours, shows and bookings from the real time", async () => {
    atFourInTheAfternoon();
    const show = (name: string, externalId: string, ...times: string[]) => ({
      entityType: "SHOW",
      name,
      externalId,
      parkId: DISNEYLAND,
      status: "OPERATING",
      showtimes: times.map((time) => ({ startTime: `2030-07-05T${time}:00+02:00` })),
    });
    stubFeeds({
      "/schedule": hours("2030-07-05"),
      "/live": {
        liveData: [
          show("Example Lion Show", "P1GS34", "12:00", "17:30", "18:30"),
          show("Example Morning Show", "P1GS00", "10:00"),
        ],
      },
    });
    open("/today");
    expect(await within(card("Park times")).findByText("09:30 to 22:00")).toBeVisible();
    expect(card("Park times")).toHaveTextContent("Closes in 6 h");
    expect(card("Park times")).toHaveTextContent("Adventure WorldHours unknown");
    expect(card("Show times")).toHaveTextContent("Later today 1 show");
    expect(card("Show times")).toHaveTextContent("Disneyland · Frontierland Theater");
    expect(card("Show times")).toHaveTextContent("Also at 18:30");
    expect(card("Show times")).toHaveTextContent("1 finished earlier today.");
    expect(
      within(card("Show times")).getByRole("link", { name: /Example Lion Show.*official site/ }),
    ).toHaveAttribute("href", expect.stringMatching(/^https:\/\/www\.disneylandparis\.com\//));
    expect(card("Your day")).toHaveTextContent("Nothing here yet");
    vi.useRealTimers();
  });

  it("filters the show times by park", async () => {
    atFourInTheAfternoon();
    const show = (name: string, externalId: string, parkId: string, ...times: string[]) => ({
      entityType: "SHOW",
      name,
      externalId,
      parkId,
      status: "OPERATING",
      showtimes: times.map((time) => ({
        startTime: `2030-07-05T${time}:00+02:00`,
        endTime: `2030-07-05T${time.replace(":05", ":30")}:00+02:00`,
      })),
    });
    stubFeeds({
      "/live": {
        liveData: [
          show("Example Lion Show", "P1GS34", DISNEYLAND, "12:00", "16:20"),
          show(
            "Example Avenue Show",
            "P2GS00",
            "ca888437-ebb4-4d50-aed2-d227f7096968",
            "16:05",
            "19:00",
          ),
          show("Example Night Lights", "P1GS99", DISNEYLAND, "22:00"),
        ],
      },
    });
    const user = open("/today");
    const shows = card("Show times");
    const soon = await within(shows).findByRole("button", { name: /^Starting within the hour/ });
    expect(soon).toHaveAccessibleName(/2 shows/);
    expect(shows).toHaveTextContent(
      "16:05in 5 minExample Avenue ShowAdventure World · lasts 25 min",
    );
    expect(shows.textContent?.match(/lasts/g)).toHaveLength(1);
    expect(shows).toHaveTextContent("Last one today");
    expect(within(shows).getByRole("button", { name: /^This evening/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await user.click(within(shows).getByRole("button", { name: "Disneyland" }));
    expect(shows).not.toHaveTextContent("Example Avenue Show");
    expect(shows).toHaveTextContent("22:00Example Night Lights");
    expect(shows).toHaveTextContent("Fireworks");
    expect(shows).toHaveTextContent("Only once today");
    vi.useRealTimers();
  });

  it("keeps Today on today before a trip, and looks ahead on the Trip screen", async () => {
    atFourInTheAfternoon();
    const day = "2030-07-08";
    saveTrip({
      ...sampleTrip,
      stage: "own",
      day,
      plan: { ...sampleTrip.plan, dates: { first: day, last: day }, bookings: [] },
    });
    stubFeeds({
      "/children": {
        children: [
          {
            id: "a-show",
            name: "Example Show",
            entityType: "SHOW",
            externalId: "P1GS00",
            parentId: DISNEYLAND,
          },
        ],
      },
      "a-show/schedule": {
        schedule: [
          { description: "Performance Time", openingTime: `${day}T17:30:00+02:00` },
          { description: "Performance Time", openingTime: "2030-07-05T18:30:00+02:00" },
        ],
      },
      "/schedule": hours(day),
    });
    const user = open("/today");
    expect(screen.getByText("Fri 5 July")).toBeVisible();
    for (const name of ["Park times", "Show times", "Your day", "Restaurants"])
      expect(card(name)).not.toHaveTextContent("Mon 8 July");
    await user.click(screen.getByRole("link", { name: "Trip" }));
    const days = card("Your day");
    const showsButton = await within(days).findByRole("button", { name: "1 show on Mon 8 July" });
    expect(await within(days).findByText("Disneyland Park open 09:30 to 22:00")).toBeVisible();
    expect(days).toHaveTextContent("Adventure World hours not published yet");
    expect(within(days).getAllByRole("button", { name: / on .* July$/ })).toEqual([showsButton]);
    await user.click(showsButton);
    const popUp = await screen.findByRole("dialog", { hidden: true });
    expect(popUp).toHaveTextContent("17:30Example Show");
    expect(popUp).not.toHaveTextContent("18:30");
    vi.useRealTimers();
  });

  it("asks only for park hours when the trip is beyond the published times", async () => {
    atFourInTheAfternoon();
    const day = "2030-08-05";
    const { dates: _, ...plan } = sampleTrip.plan;
    saveTrip({
      ...sampleTrip,
      stage: "own",
      day,
      plan: {
        ...plan,
        dates: { first: day, last: "2030-08-06" },
        bookings: [],
        stay: { ...plan.stay, ticket: "both-parks" },
        parkByDay: { [day]: "disneyland-park" },
      },
    });
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      if (url.endsWith("/schedule/2030/08")) return Response.json(hours(day));
      throw new Error("Tests have no network");
    });
    const user = open("/trip");
    const days = card("Your days");
    expect(await within(days).findByText("Open 09:30 to 22:00")).toBeVisible();
    expect(days).toHaveTextContent("Park hours not published yet They'll appear here");
    expect(asked.some((url) => url.endsWith("/children"))).toBe(false);

    await editTrip(user);
    await choose(user, "Tue 6 August", "Adventure World");
    await pressDone(user);
    expect(card("Your days")).toHaveTextContent("Adventure WorldPark hours not published yet");
    vi.useRealTimers();
  });

  it("never invents times when the feeds fail", async () => {
    open("/today");
    expect(await within(card("Park times")).findAllByText("Hours unknown")).toHaveLength(2);
    expect(
      await within(card("Show times")).findByText(/show times are not available/),
    ).toBeVisible();
  });
});

describe("Your day", { timeout: 15_000 }, () => {
  const DUMBO = { kind: "ride", placeId: "dumbo", name: "Dumbo" } as const;
  const card = async () => {
    const section = (await answer("Your day")).closest("section");
    if (!section) throw new Error("No card");
    return within(section);
  };
  beforeEach(() => {
    vi.useFakeTimers({ now: Date.UTC(2030, 6, 5, 14, 0), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    saveTrip(newTrip);
  });
  const tripOn = (first: string, last = first) =>
    saveTrip({ ...sampleTrip, plan: { ...sampleTrip.plan, bookings: [], dates: { first, last } } });
  const save = (thing: Addable, when: When) =>
    act(() => myDay.save(newEntry(thing, when, new Date().toISOString())));
  const annette = { name: "Add Annette's Diner to your day" };
  const openVillage = async () => {
    const user = open("/today");
    await user.click(await screen.findByRole("button", { name: /^Disney Village/ }));
    return user;
  };
  const press = async (user: User, name: string) =>
    user.click(await screen.findByRole("button", { name, hidden: true }));

  it("starts a trip for today with the first thing saved, and takes it back with Undo", async () => {
    const user = await openVillage();
    await user.click(await screen.findByRole("button", annette));
    await press(user, "Add it");
    expect(
      await screen.findByText("Added to your day at 16:00. Started a trip for today."),
    ).toBeVisible();
    expect((await card()).getByText("1 done so far")).toBeVisible();
    for (const fact of ["Food", "Disney Village", "Added by you"])
      expect((await card()).getByText(fact)).toBeVisible();
    expect(loadTrip()).toMatchObject({
      stage: "own",
      plan: { dates: { first: "2030-07-05", last: "2030-07-05" } },
    });
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect((await card()).getByText("Nothing here yet")).toBeVisible();
    expect(loadTrip().stage).toBe("setup");
  });

  it("keeps the trip on Undo once something else is in it", async () => {
    const user = await openVillage();
    await user.click(await screen.findByRole("button", annette));
    await press(user, "Add it");
    save(DUMBO, "now");
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect((await card()).getByText("1 done so far")).toBeVisible();
    expect(loadTrip().stage).toBe("own");
  });

  it.each([
    ["a day trip just started", "2030-07-05", "2030-07-05"],
    ["a longer trip already under way", "2030-07-03", "2030-07-06"],
  ])("lists the next stop on Now too, on %s", async (_, first, last) => {
    tripOn(first, last);
    const startsAt = "2030-07-05T14:04:00.000Z";
    save({ kind: "show", placeId: "example", name: "Example Show" }, { startsAt });
    const openToday = {
      type: "OPERATING",
      openingTime: "2030-07-05T08:00:00Z",
      closingTime: "2030-07-05T20:00:00Z",
    };
    vi.stubGlobal("fetch", async (url: string) => {
      if (url !== PARK_HOURS_URL) throw new Error("Tests have no network");
      const parks = [
        "dae968d5-630d-4719-8b06-3d107e944401",
        "ca888437-ebb4-4d50-aed2-d227f7096968",
      ];
      return Response.json({ parks: parks.map((id) => ({ id, schedule: [openToday] })) });
    });
    open("/app");
    expect(await screen.findByText("In your day")).toBeVisible();
    expect((await card()).getByText("Example Show")).toBeVisible();
    expect((await card()).getByText("16:04")).toBeVisible();
    expect((await card()).queryByText("Nothing else planned today.")).toBeNull();
  });

  it("links to the bookings of today's trip, and only when there is one", async () => {
    const user = open("/today");
    expect((await card()).queryByRole("link")).toBeNull();
    cleanup();
    localStorage.clear();
    tripOn("2030-07-05");
    open("/today");
    const link = (await card()).getByRole("link", { name: "Add or change bookings" });
    expect(link.getAttribute("href")).toMatch(/^\/trip\?trip=[\da-f-]{36}#bookings$/);
    await user.click(link);
    expect(await screen.findByRole("heading", { name: "Trip" })).toBeVisible();
  });

  it("hides what was saved for a day that has no trip", async () => {
    save(DUMBO, "now");
    open("/today");
    expect((await card()).getByText("Nothing here yet")).toBeVisible();
  });

  it("takes something typed in, and undoes a removal", async () => {
    const user = open("/today");
    await user.click((await card()).getByRole("button", { name: "Add something" }));
    const search = await screen.findByRole("combobox", { hidden: true });
    await user.type(search, "Hot chocolate");
    await user.keyboard("{Enter}");
    await press(user, "Add it");
    expect(await screen.findByText(/^Added to your day at 16:00/)).toBeVisible();
    await user.click((await card()).getByRole("button", { name: /^16:00Hot chocolate/ }));
    await user.click(await screen.findByRole("button", { name: "Remove", hidden: true }));
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect((await card()).getByText("1 done so far")).toBeVisible();
  });

  it("ticks off a plan with no time once it is done", async () => {
    tripOn("2030-07-05");
    save({ kind: "meal", placeId: "x", name: "Example Café" }, { someTimeOn: "2030-07-05" });
    const user = open("/today");
    expect(await card()).toBeDefined();
    await user.click((await card()).getByRole("button", { name: /Example Café/ }));
    await user.click(await screen.findByRole("button", { name: "Done it", hidden: true }));
    expect((await card()).getByText("1 done so far")).toBeVisible();
    expect((await card()).getByText("Nothing else planned today.")).toBeVisible();
  });

  it("can't tick off a ride planned for a day that hasn't come", async () => {
    tripOn("2030-07-05", "2030-07-06");
    save(DUMBO, { startsAt: "2030-07-06T10:00:00.000Z" });
    const user = open("/trip");
    await user.click(await screen.findByRole("button", { name: /^Dumbo Planned/ }));
    expect(await screen.findByRole("button", { name: "Remove", hidden: true })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Done it", hidden: true })).toBeNull();
  });

  it("says when to leave for the next booking, and keeps it out of the header", async () => {
    const [lunch] = sampleTrip.plan.bookings;
    if (!lunch) throw new Error("No booking");
    saveTrip({
      ...sampleTrip,
      plan: {
        ...sampleTrip.plan,
        dates: { first: "2030-07-05", last: "2030-07-06" },
        bookings: [{ ...lunch, startsAt: "2030-07-05T16:30:00.000Z" }],
      },
    });
    open("/today");
    expect((await card()).getByText(/^leave by \d\d:\d\d$/)).toBeVisible();
    expect(screen.getByRole("banner")).not.toHaveTextContent(/leave by/i);
  });

  it("asks which day of a trip that hasn't started, and shows it there", async () => {
    saveTrip({
      ...sampleTrip,
      plan: { ...sampleTrip.plan, dates: { first: "2030-07-08", last: "2030-07-09" } },
    });
    const user = open("/today");
    await user.click(await screen.findByRole("button", { name: /^Disney Village/ }));
    await user.click(
      await screen.findByRole("button", { name: "Add Annette's Diner to your day" }),
    );
    await user.click(await screen.findByRole("button", { name: "Tue 9 July", hidden: true }));
    expect(await screen.findByText("Added to Tue 9 July")).toBeVisible();
    expect((await card()).getByText("Nothing here yet")).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Trip" }));
    expect(await screen.findByRole("button", { name: /^Annette's Diner Planned/ })).toBeVisible();
  });

  it("hopes for a ride on a day of the trip, then ticks it off, and Undo brings it back", async () => {
    tripOn("2030-07-04", "2030-07-06");
    act(() => {
      const tripId = loadDeviceTrips().localId;
      wishes.save({ tripId, rideId: DUMBO.placeId, name: "Dumbo", day: "2030-07-04" });
    });
    const user = open("/today");
    expect((await card()).getByText("From Thursday")).toBeVisible();
    await user.click((await card()).getByRole("button", { name: /^Dumbo/ }));
    await user.click(await screen.findByRole("button", { name: "Sat 6 July", hidden: true }));
    expect(await screen.findByText("On your wish list for Sat 6 July")).toBeVisible();
    expect((await card()).queryByText("Hoping to ride")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await user.click((await card()).getByRole("button", { name: "Been on Dumbo" }));
    expect((await card()).getByText("1 done so far")).toBeVisible();
    expect(wishes.current().items).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect((await card()).getByRole("button", { name: "Been on Dumbo" })).toBeVisible();
  });

  it("shows each trip day's hoped-for rides, and the ones for any day", async () => {
    tripOn("2030-07-08", "2030-07-09");
    act(() => {
      const tripId = loadDeviceTrips().localId;
      wishes.save({ tripId, rideId: DUMBO.placeId, name: "Dumbo", day: "2030-07-09" });
      wishes.save({ tripId, rideId: "other", name: "Example Coaster", day: null });
    });
    open("/trip");
    const days = (await screen.findByRole("heading", { name: "Your days" })).closest("section");
    if (!days) throw new Error("No days");
    const dayOf = (name: string) =>
      within(days).getByRole("heading", { name }).closest("li") ?? days;
    expect(within(dayOf("Tue 9 July")).getByRole("button", { name: /^Dumbo/ })).toBeVisible();
    expect(
      within(dayOf("Any day")).getByRole("button", { name: /^Example Coaster/ }),
    ).toBeVisible();
  });

  it("takes a suggestion for today without asking, even when the trip is later", async () => {
    saveTrip({
      ...sampleTrip,
      plan: { ...sampleTrip.plan, dates: { first: "2030-07-08", last: "2030-07-09" } },
    });
    const onAdded = vi.fn();
    render(
      <TripProvider>
        <AddSuggested thing={DUMBO} when={{ someTimeOn: "2030-07-05" }} onAdded={onAdded}>
          Let's go
        </AddSuggested>
      </TripProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Let's go" }));
    expect(onAdded).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
    cleanup();
    open("/today");
    expect((await card()).getByRole("button", { name: /Dumbo/ })).toBeVisible();
  });

  it("shows on Now only on a day with a trip", async () => {
    open("/app");
    expect(screen.queryByRole("heading", { name: "Your day" })).toBeNull();
    cleanup();
    tripOn("2030-07-05");
    open("/app");
    save(DUMBO, "now");
    expect((await card()).getByText("1 done so far")).toBeVisible();
    save(DUMBO, { startsAt: "2030-07-05T15:30:00.000Z" });
    expect((await card()).getByText("in 1 h 30 min")).toBeVisible();
  });
});

describe("Playground", () => {
  it("still opens by its address, but is not in the menu", async () => {
    open("/playground");
    await screen.findByRole("heading", { level: 1, name: "Playground" });
    const menu = within(screen.getByRole("navigation", { name: "Main" }));
    expect(menu.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Now",
      "Today",
      "Rides",
      "Trip",
    ]);
  });

  it("changes its answer when a ride closes", async () => {
    const user = open("/playground");
    await choose(user, "It's a Small World status", "Closed");
    expect(within(screen.getByLabelText("Current answer")).getByText("Try Dumbo")).toBeVisible();
  });

  it("does not promise times when the wait feed fails", async () => {
    const user = open("/playground");
    await user.click(screen.getByRole("switch", { name: "Wait feed working" }));
    expect(screen.getByLabelText("Current answer")).toHaveTextContent(
      "Wait times are unknown right now",
    );
  });
});

describe("Trip", () => {
  it("shows weather for each day of your own trip", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 0, 5, 12), toFake: ["Date"] });
    const daily = {
      time: ["2030-01-19", "2030-01-20"],
      weather_code: [0, 61],
      temperature_2m_max: [9.2, 7.6],
      temperature_2m_min: [1, 2],
      precipitation_probability_max: [10, 85],
    };
    vi.stubGlobal("fetch", async () => Response.json({ daily }));
    saveTrip({
      ...sampleTrip,
      stage: "own",
      day: "2030-01-20",
      plan: { ...sampleTrip.plan, dates: { first: "2030-01-20", last: "2030-01-21" } },
    });
    open("/trip");
    expect(await screen.findByText("Early: rain")).toBeVisible();
    const rows = screen
      .getAllByRole("listitem")
      .filter((row) => /January.*High/.test(row.textContent));
    expect(rows[0]).toHaveTextContent("Sun 20 JanuaryEarly: rainHigh 8°, low 2°85% chance");
    expect(rows[1]).toHaveTextContent("Mon 21 JanuaryUsual for JanuaryHigh 7°, low 2°Rain 4 days");
    vi.useRealTimers();
  });

  const height = () => screen.getByRole("textbox", { name: "Child 2 height (cm)" });

  const shownError = () =>
    screen.queryByText("Not used. Enter a number from 50 to 220.", {
      ignore: "[data-ui-sdk-announcer]",
    });

  it("rejects an impossible height and treats it as unknown", async () => {
    const user = open("/trip");
    await editTrip(user);
    await user.clear(height());
    await user.type(height(), "1100");
    await user.tab();
    expect(height()).toHaveValue("1100");
    expect(height()).toBeInvalid();
    expect(shownError()).toBeVisible();
    expect(height()).toHaveAccessibleDescription("Not used. Enter a number from 50 to 220.");
    expect(loadTrip().plan.party.at(-1)?.heightCm).toBeNull();

    await user.clear(height());
    await user.type(height(), "112{Enter}");
    expect(height()).toBeValid();
    expect(shownError()).not.toBeInTheDocument();
    expect(loadTrip().plan.party.at(-1)?.heightCm).toBe(112);
  });

  it("stops stepping at the limits and starts from a typical height when empty", async () => {
    const user = open("/trip");
    await editTrip(user);
    await user.clear(height());
    await user.type(height(), "220{Enter}{ArrowUp}");
    expect(height()).toHaveValue("220");
    await user.clear(height());
    await user.tab();
    await user.click(screen.getByRole("button", { name: "Increase Child 2 height" }));
    expect(height()).toHaveValue("110");
    expect(loadTrip().plan.party.at(-1)?.heightCm).toBe(110);
  });

  it("asks for heights only when there are children, and never for adults", async () => {
    const user = open("/trip");
    await editTrip(user);
    expect(screen.getAllByRole("textbox", { name: /height/ })).toHaveLength(2);
    expect(screen.queryByRole("textbox", { name: /Adult \d height/ })).not.toBeInTheDocument();
    const children = screen.getByRole("textbox", { name: "Children" });
    await user.clear(children);
    await user.type(children, "0{Enter}");
    expect(screen.queryByRole("textbox", { name: /height/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/ages and heights/i)).not.toBeInTheDocument();
  });
});

describe("A saved trip", { timeout: 15_000 }, () => {
  const ownTrip = {
    ...sampleTrip,
    plan: {
      ...sampleTrip.plan,
      dates: { first: "2030-03-09", last: "2030-03-10" },
      stay: { hotelId: "sequoia-lodge", extraMagicTime: null, breakfast: null, ticket: null },
      bookings: sampleTrip.plan.bookings.slice(0, 1).map((booking) => ({
        ...booking,
        title: "Example lunch",
        startsAt: "2030-03-12T11:15:00.000Z",
      })),
    },
  };

  it("reads like a booking, with nothing to change until a part is edited", async () => {
    saveTrip(ownTrip);
    const user = open("/trip");
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("heading", { name: "Sequoia Lodge" })).toBeVisible();
    expect(main.getByText("2 days, 1 night")).toBeVisible();
    expect(main.getByText("Breakfast not added")).toBeVisible();
    expect(main.getByText("Example lunch")).toBeVisible();
    expect(main.getByText("Outside your trip dates")).toBeVisible();
    expect(
      main.getAllByRole("button", { name: /^Add to/ }).map((button) => button.ariaLabel),
    ).toEqual(["Add to Sat 9 March", "Add to Sun 10 March"]);
    expect(main.queryAllByRole("textbox")).toHaveLength(0);
    expect(main.queryAllByRole("switch")).toHaveLength(0);

    expect(main.getAllByRole("button", { name: /^Edit/ })).toHaveLength(1);
    await editTrip(user);
    expect(main.getByRole("heading", { name: "Edit your trip" })).toHaveFocus();
    await user.click(main.getByRole("button", { name: "At the hotel" }));
    await pressDone(user);
    expect(main.getByText("Breakfast at the hotel")).toBeVisible();
    expect(main.getByRole("button", { name: "Edit trip" })).toHaveFocus();
  });

  it.each([
    ["before the trip", "2030-03-07T12:00:00Z", ["Sat 9 March", "Sun 10 March", "Mon 11 March"]],
    ["just after midnight in Paris", "2030-03-09T23:30:00Z", ["Sun 10 March", "Mon 11 March"]],
    ["after the trip", "2030-03-12T12:00:00Z", []],
  ])("offers to add only to today and later days: %s", (_, now, days) => {
    vi.useFakeTimers({ now: Date.parse(now), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    const dates = { first: "2030-03-09", last: "2030-03-11" };
    saveTrip({ ...ownTrip, plan: { ...ownTrip.plan, dates } });
    open("/trip");
    expect(screen.getByRole("heading", { name: "Sat 9 March" })).toBeVisible();
    const adds = screen.queryAllByRole("button", { name: /^Add to \w{3} \d/ });
    expect(adds.map((button) => button.ariaLabel)).toEqual(days.map((day) => `Add to ${day}`));
  });

  it("keeps the dates open while they make no sense", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 2, 1, 12), toFake: ["Date"] });
    saveTrip(ownTrip);
    const user = open("/trip");
    await editTrip(user);
    fireEvent.change(screen.getByLabelText("Arrive"), { target: { value: "2030-03-20" } });
    fireEvent.blur(screen.getByLabelText("Arrive"));
    await pressDone(user);
    expect(screen.getByLabelText("Arrive")).toBeInvalid();
    expect(loadTrip().plan.dates).toEqual(ownTrip.plan.dates);
    vi.useRealTimers();
  });

  it("counts down cheerfully, and still says when the trip is only on this device", () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 2, 1, 12), toFake: ["Date"] });
    saveTrip(ownTrip);
    open("/trip");
    expect(screen.getByText("8 sleeps to go")).toBeVisible();
    expect(screen.getByText("Saved on this device only.")).toBeVisible();
    vi.useRealTimers();
  });

  it("shows a day trip with one date and no hotel, and gives the hotel back after a change of mind", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 2, 1, 12), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    saveTrip({ ...ownTrip, plan: { ...ownTrip.plan, bookings: [] } });
    const user = open("/trip");
    const main = within(screen.getByRole("main"));
    await editTrip(user);
    await user.click(main.getByRole("button", { name: "Day trip" }));
    expect(screen.queryByRole("combobox", { name: "Hotel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /time \(optional\)/ })).not.toBeInTheDocument();
    expect(loadTrip().plan).toMatchObject({
      arrivesAt: null,
      leavesAt: null,
      dates: { first: "2030-03-09", last: "2030-03-09" },
      stay: { hotelId: "none", extraMagicTime: false, breakfast: "none", ticket: null },
    });
    await user.click(main.getByRole("button", { name: "Multi-day trip" }));
    expect(loadTrip().plan).toMatchObject({
      dates: ownTrip.plan.dates,
      stay: ownTrip.plan.stay,
    });

    await user.click(main.getByRole("button", { name: "Day trip" }));
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2030-03-12" } });
    fireEvent.blur(screen.getByLabelText("Date"));
    await pressDone(user);
    expect(main.getByRole("heading", { name: "Day trip" })).toBeVisible();
    expect(main.getAllByText("12 March")).toHaveLength(1);
    expect(main.queryByText("Leave")).not.toBeInTheDocument();
    expect(main.queryByText(/times not added/i)).not.toBeInTheDocument();
    expect(main.getByRole("heading", { name: "Your day" })).toBeVisible();
    expect(main.queryByText(/hotel|breakfast|extra magic/i)).not.toBeInTheDocument();
  });

  it("opens a booking to change or remove it", async () => {
    saveTrip(ownTrip);
    const user = open("/trip");
    const row = () => screen.getByRole("button", { name: /^Example lunch .*Change$/ });
    await user.click(row());
    expect(screen.getByRole("heading", { name: "Change a table booking" })).toBeVisible();
    await pickTime(user, "Starts at", "13:30");
    await user.click(screen.getByRole("button", { name: "Save booking" }));
    expect(row()).toHaveTextContent("13:30");
    await user.click(row());
    await user.click(screen.getByRole("button", { name: "Remove Example lunch" }));
    await user.click(await screen.findByRole("button", { name: "Remove", hidden: true }));
    expect(loadTrip().plan.bookings).toEqual([]);
  });

  it("goes from the Today screen to the days with bookings", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 2, 9, 12), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    saveTrip(ownTrip);
    const user = open("/today");
    await user.click(screen.getByRole("link", { name: "Add or change bookings" }));
    expect(await screen.findByRole("heading", { name: "Your days" })).toHaveFocus();
  });
});

describe("Moving between screens", () => {
  it("names each screen and moves focus to its heading", async () => {
    const user = open("/app");
    expect(document.title).toBe("Now | Park Day Planner");
    await user.click(screen.getByRole("link", { name: "Trip" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Trip" })).toHaveFocus();
    expect(document.title).toBe("Trip | Park Day Planner");
  });
});

describe("Adding a trip", { timeout: 15_000 }, () => {
  const TODAY = "2030-01-06";
  const JUST_AFTER_MIDNIGHT_IN_PARIS = Date.parse(`${TODAY}T00:30:00+01:00`);
  const day = (fromToday: number) =>
    new Date(Date.parse(TODAY) + fromToday * 86_400_000).toISOString().slice(0, 10);
  const step = (name: string) => screen.findByRole("heading", { level: 1, name });
  const press = (user: User, name: string) => user.click(screen.getByRole("button", { name }));
  const enterDate = (field: string, date: string) => {
    fireEvent.change(screen.getByLabelText(field), { target: { value: date } });
    fireEvent.blur(screen.getByLabelText(field));
  };
  const enterDates = (first: string, last: string) => {
    enterDate("Arrive", first);
    enterDate("Leave", last);
  };
  const addTrip = async () => {
    const user = open("/trip");
    await press(user, "Add a trip");
    await step("When are you going?");
    return user;
  };
  beforeEach(() => {
    vi.useFakeTimers({ now: JUST_AFTER_MIDNIGHT_IN_PARIS, toFake: ["Date"] });
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("goes from the questions to a plan, which the Trip screen can then change", async () => {
    const user = await addTrip();
    enterDates(day(10), day(12));
    await press(user, "Next");

    expect(await step("Who's going?")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Increase Children" }));
    await user.type(screen.getByRole("textbox", { name: "Child 1 age (years)" }), "5{Enter}");
    await press(user, "Next");

    await step("Hotel and tickets");
    await choose(user, "Hotel", "Sequoia Lodge");
    expect(screen.getByRole("img", { name: "Drawing of Sequoia Lodge" })).toBeVisible();
    const earlyEntry = within(screen.getByRole("group", { name: "Extra Magic Time" }));
    expect(earlyEntry.getByRole("button", { name: "Yes" })).toHaveAttribute("aria-pressed", "true");
    await press(user, "At the hotel");
    await press(user, "Next");

    await step("Anything booked?");
    await press(user, "Table");
    await choose(user, "Restaurant", "Bistrot Chez Rémy");
    expect(screen.getByText("In Worlds of Pixar, Adventure World")).toBeVisible();
    for (const name of ["People", "Lasts about (min)", "Arrive early by (min)"])
      expect(screen.queryByRole("textbox", { name })).not.toBeInTheDocument();
    await pickTime(user, "Starts at", "18:30");
    await press(user, "Save booking");
    expect(await screen.findByText("Saved Bistrot Chez Rémy.")).toHaveFocus();
    expect(screen.getByText(/18:30, Worlds of Pixar, Adventure World, for 3/)).toBeVisible();
    expect(loadTrip().plan.bookings).toMatchObject([
      {
        kind: "meal",
        startsAt: expect.stringContaining(day(10)),
        durationMinutes: 60,
        arrivalBufferMinutes: 10,
      },
    ]);
    await press(user, "See my plan");
    await user.click(await screen.findByRole("link", { name: "Now" }));

    expect(await screen.findByText("10 days until you arrive")).toBeVisible();

    await user.click(screen.getByRole("link", { name: "Trip" }));
    await user.click(screen.getByRole("button", { name: /^Bistrot Chez Rémy .*Change$/ }));
    await press(user, "Remove Bistrot Chez Rémy");
    await user.click(await screen.findByRole("button", { name: "Remove", hidden: true }));
    await user.click(screen.getAllByRole("button", { name: /^Add to \w{3} \d/ })[0] as HTMLElement);
    await press(user, "Character meet");
    await user.type(screen.getByLabelText("Character"), "Example character");
    await choose(user, "Where", "Fantasyland");
    await pickTime(user, "Starts at", "11:00");
    await press(user, "Save booking");
    expect(loadTrip().plan).toMatchObject({
      stay: { hotelId: "sequoia-lodge", extraMagicTime: true, breakfast: "hotel" },
      party: [{}, {}, { label: "Child 1", ageYears: 5, heightCm: null }],
      bookings: [{ title: "Example character", kind: "character-meet", partySize: null }],
    });
  });

  it("opens on the parks when there is no trip, with nothing made up", async () => {
    open("/app");
    expect(await answer("What’s on in the parks")).toBeVisible();
    expect(screen.queryByText(/until you arrive/)).not.toBeInTheDocument();
    expect(screen.queryByText(/made-up/)).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Your day" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Live queues, park times and shows/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See live queue times" })).toHaveAttribute(
      "href",
      "/rides",
    );
  });

  it("asks a day trip for one date and its parks, never a hotel", async () => {
    const user = await addTrip();
    await press(user, "Day trip");
    await press(user, "Next");
    expect(screen.getByLabelText("Date")).toHaveAccessibleDescription(
      "Choose the day of your trip.",
    );
    enterDate("Date", day(3));
    await press(user, "Next");
    await step("Who's going?");
    await press(user, "Next");
    expect(await step("Which parks?")).toBeVisible();
    expect(screen.queryByRole("combobox", { name: "Hotel" })).not.toBeInTheDocument();
    expect(screen.queryByText(/breakfast|extra magic/i)).not.toBeInTheDocument();
    const main = within(screen.getByRole("main"));
    expect(main.getByText("Not decided yet")).toBeVisible();
    await press(user, "Adventure World");
    expect(main.getByText("Adventure World only")).toBeVisible();
    expect(loadTrip().plan).toMatchObject({
      dates: { first: day(3), last: day(3) },
      stay: { hotelId: "none", extraMagicTime: false, ticket: "one-park" },
      parkByDay: { [day(3)]: "adventure-world" },
    });
    await press(user, "Disneyland Park");
    expect(main.getByText("Both parks, same day")).toBeVisible();
    expect(loadTrip().plan).toMatchObject({ stay: { ticket: "both-parks" }, parkByDay: {} });
  });

  it("goes back to the Trip screen when adding is cancelled", async () => {
    const user = await addTrip();
    await press(user, "Cancel");
    expect(await screen.findByRole("button", { name: "Add a trip" })).toBeVisible();
  });

  it("keeps the dates when the rest is skipped", async () => {
    const user = await addTrip();
    enterDates(day(1), day(1));
    await press(user, "Next");
    await step("Who's going?");
    await press(user, "Skip");
    await user.click(await screen.findByRole("link", { name: "Now" }));
    expect(await screen.findByText("1 day until you arrive")).toBeVisible();
  });

  it("keeps dates picked on the first step when it is skipped", async () => {
    const user = await addTrip();
    enterDates(day(1), day(1));
    await press(user, "Skip");
    await user.click(await screen.findByRole("link", { name: "Now" }));
    expect(await screen.findByText("1 day until you arrive")).toBeVisible();
  });

  it("saves changed dates by itself, and says when they are not saved", async () => {
    const user = await addTrip();
    enterDates(day(1), day(3));
    await press(user, "Skip");
    await screen.findByRole("heading", { name: "Dates" });
    await editTrip(user);
    enterDate("Leave", day(2));
    expect(screen.getByText("Saved")).toBeVisible();
    expect(loadTrip().plan.dates).toEqual({ first: day(1), last: day(2) });
    enterDate("Arrive", day(5));
    expect(screen.getByLabelText("Arrive")).toBeInvalid();
    expect(screen.getByLabelText("Arrive")).toHaveAccessibleDescription(
      "Choose the day you arrive, then the day you leave, up to 30 days in all.",
    );
    expect(loadTrip().plan.dates).toEqual({ first: day(1), last: day(2) });
    enterDate("Leave", day(7));
    await waitFor(() => expect(screen.getByLabelText("Arrive")).toBeValid());
    expect(loadTrip().plan.dates).toEqual({ first: day(5), last: day(7) });
    await pressDone(user);
    expect(screen.getByText("3 days, 2 nights")).toBeVisible();
  });

  it("takes a time from just the hour, keeps minutes picked first, and can be cleared", async () => {
    const user = await addTrip();
    enterDates(day(1), day(2));
    const pick = (part: string, option: string) =>
      pickPartOfTime(user, "Arrival time (optional)", part, option);
    const saved = () => loadTrip().plan.arrivesAt;
    await pick("Minutes", "35");
    expect(saved()).toBeNull();
    await pick("Hour", "14");
    expect(saved()).toBe(parisTimeToInstant(day(1), "14:35"));
    await pick("Hour", "No time");
    expect(saved()).toBeNull();
    await pick("Hour", "09");
    expect(saved()).toBe(parisTimeToInstant(day(1), "09:00"));
    await press(user, "Next");
    await step("Who's going?");
  });

  it("does not save the old date when the new one makes no sense", async () => {
    const user = await addTrip();
    enterDates(day(1), day(2));
    enterDate("Arrive", "someday");
    await press(user, "Next");
    expect(screen.getByLabelText("Arrive")).toHaveAccessibleDescription(
      "Choose the day you arrive, then the day you leave, up to 30 days in all.",
    );
    expect(loadTrip().plan.dates).toBeNull();
  });

  it("explains missing and impossible dates, and goes to the first one", async () => {
    const user = await addTrip();
    await press(user, "Next");
    expect(screen.getByLabelText("Arrive")).toHaveFocus();
    expect(screen.getByLabelText("Arrive")).toHaveAccessibleDescription(
      "Choose the days you arrive and leave.",
    );
    for (const [first, last] of [
      [day(5), day(4)],
      [day(5), day(35)],
    ] as const) {
      enterDates(first, last);
      await press(user, "Next");
      expect(screen.getByLabelText("Arrive")).toHaveFocus();
      expect(screen.getByLabelText("Arrive")).toHaveAccessibleDescription(
        "Choose the day you arrive, then the day you leave, up to 30 days in all.",
      );
    }
  });

  it("asks what is missing from a booking", async () => {
    const user = await addTrip();
    enterDates(day(5), day(6));
    await press(user, "Next");
    await press(user, "Next");
    await press(user, "Next");
    await press(user, "Show");
    expect(screen.getByRole("textbox", { name: "Lasts about (min)" })).toHaveValue("30");
    await press(user, "Save booking");
    expect(screen.getByLabelText("Show")).toHaveFocus();
    const hour = within(screen.getByRole("group", { name: "Starts at" })).getByRole("combobox", {
      name: "Hour",
    });
    expect(hour).toBeInvalid();
    expect(hour).toHaveAccessibleDescription("Add the start time.");
    expect(screen.queryByRole("button", { name: "See my plan" })).not.toBeInTheDocument();
  });

  it("keeps the timings of a table booked before the form got shorter", async () => {
    const user = await addTrip();
    enterDates(day(5), day(5));
    await press(user, "Skip");
    await screen.findByRole("heading", { name: "Date" });
    const trip = loadTrip();
    const dinner = {
      id: "dinner",
      kind: "meal",
      title: "Example Bistro",
      placeId: "fantasyland",
      areaId: "fantasyland",
      startsAt: `${day(5)}T17:30:00.000Z`,
      durationMinutes: 90,
      arrivalBufferMinutes: 25,
      partySize: 4,
    } as const;
    cleanup();
    saveTrip({ ...trip, plan: { ...trip.plan, bookings: [dinner] } });
    open("/trip");
    await screen.findByText("Example Bistro");
    await user.click(screen.getByRole("button", { name: /^Example Bistro .*Change$/ }));
    expect(screen.queryByRole("textbox", { name: "Lasts about (min)" })).not.toBeInTheDocument();
    await pickTime(user, "Starts at", "19:00");
    await press(user, "Save booking");
    expect(loadTrip().plan.bookings).toMatchObject([
      { startsAt: `${day(5)}T18:00:00.000Z`, durationMinutes: 90, arrivalBufferMinutes: 25 },
    ]);
  });

  it("sends a link to a later step back to the dates", async () => {
    await addTrip();
    cleanup();
    open("/welcome/bookings");
    await step("When are you going?");
  });

  it("keeps the About page open to everyone", async () => {
    open("/about");
    await step("About");
    for (const name of ["Powered by Queue-Times.com", "Powered by ThemeParks.wiki"])
      expect(screen.getByRole("link", { name })).toBeVisible();
  });
});

describe("Park vibes", () => {
  const PARK = "dae968d5-630d-4719-8b06-3d107e944401";
  const vibesCard = async () => {
    const heading = await screen.findByRole("heading", { name: "Park vibes" });
    const card = heading.closest("section");
    if (!card) throw new Error("The Park vibes card is missing");
    return within(card);
  };
  const ride = (id: string, waitTime: number, status = "OPERATING", parkId = PARK) => ({
    entityType: "ATTRACTION",
    id,
    name: id,
    parkId,
    status,
    queue: { STANDBY: { waitTime } },
  });

  it("shows each park's level and shortest big ride, and nothing more", async () => {
    const liveData = [
      ride("852d957c-382e-4afb-bb74-70c9a79055df", 98),
      ride("5d0ce227-7ad0-4402-a95b-6cf56f25a8ec", 40),
      ride("7c5b2c2d-1082-4e5c-b155-dc492db16e6e", 110),
      ride("46406e4a-4a02-4d30-89bc-ef1ed63c1ff9", 56),
      ride("bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de", 16),
      ride("a ride next door", 0, "CLOSED", "ca888437-ebb4-4d50-aed2-d227f7096968"),
    ];
    vi.stubGlobal("fetch", async () => Response.json({ liveData }));
    open("/app");
    const card = await vibesCard();
    expect(await card.findByText("Very busy")).toBeVisible();
    expect(card.getByText("Queues are 100% longer than usual")).toBeVisible();
    expect(card.getByText("Indiana Jones and the Temple of Peril")).toBeVisible();
    expect(card.getByText("140 cm or taller")).toBeVisible();
    expect(card.getByText("40 min")).toBeVisible();
    expect(card.getByText("Rides closed")).toBeVisible();
    expect(card.getAllByRole("link").map((link) => link.textContent.trim())).toEqual([
      "See live queue times",
    ]);
  });

  it("lists surprise closures and big lasting ones, but not a ride finished for the day", async () => {
    vi.useFakeTimers({ now: Date.parse("2030-01-15T12:00:00+01:00"), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    const ago = (days: number) => new Date(Date.now() - days * 24 * 60 * 60_000).toISOString();
    const closed = (id: string, name: string, days: number, status = "CLOSED") => ({
      ...ride(id, 0, status),
      name,
      lastUpdated: ago(days),
    });
    const FINISHED = "finished-ride";
    const liveData = [
      ride("852d957c-382e-4afb-bb74-70c9a79055df", 40),
      closed("7c5b2c2d-1082-4e5c-b155-dc492db16e6e", "Peter Pan's Flight", 0, "DOWN"),
      closed("5d0ce227-7ad0-4402-a95b-6cf56f25a8ec", "Indiana Jones", 60),
      closed("small-lasting", "Small Station", 60),
      closed("small-surprise", "Small Surprise", 1),
      closed(FINISHED, "Finished Ride", 0),
    ];
    vi.stubGlobal("fetch", async (url: string) => {
      if (!url.includes("/schedule")) return Response.json({ liveData });
      const finished = { type: "OPERATING", openingTime: ago(0.002), closingTime: ago(0.001) };
      return Response.json({ schedule: url.includes(FINISHED) ? [finished] : [] });
    });
    open("/app");
    const card = await vibesCard();
    await card.findByText("Small Surprise");
    expect(card.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      "Peter Pan's FlightStopped for now",
      "Small SurpriseNot opened today",
      "Indiana Jones and the Temple of PerilSince November 2029",
    ]);
  });

  it("holds back what is below a trip's suggestion until closures are known, and only once", async () => {
    vi.useFakeTimers({ now: Date.parse("2030-01-15T12:00:00+01:00"), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    const { promise: hoursMayAnswer, resolve: answerHours } = Promise.withResolvers<void>();
    const recentlyClosed = (id: string) => ({
      ...ride(id, 0, "CLOSED"),
      lastUpdated: "2030-01-15T10:30:00Z",
    });
    const liveData = [
      ride("852d957c-382e-4afb-bb74-70c9a79055df", 40),
      recentlyClosed("first-closed"),
    ];
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("-closed/schedule")) await hoursMayAnswer;
      return Response.json(url.includes("/schedule") ? { schedule: [] } : { liveData });
    });
    open("/app");
    const card = await vibesCard();
    const below = await screen.findByRole("heading", { name: "The rest of your day" });
    await card.findByText("Big Thunder Mountain");
    expect(below.closest(".settling")).not.toBeNull();
    answerHours();
    await card.findByText("first-closed");
    expect(below.closest(".settling")).toBeNull();
    liveData.push(recentlyClosed("second-closed"));
    vi.setSystemTime(Date.parse("2030-01-15T12:10:00+01:00"));
    await act(() => resortLive.refreshNow());
    await card.findByText("second-closed");
    expect(below.closest(".settling")).toBeNull();
  });

  it("says unknown, not quiet, when the feed cannot be reached", async () => {
    open("/app");
    const card = await vibesCard();
    expect(await card.findAllByText("Unknown")).toHaveLength(4);
    expect(card.queryByText("Quiet")).toBeNull();
  });
});

describe("Rides", () => {
  const ride = (
    name: string,
    waitTime: number | null,
    status = "OPERATING",
    parkId = "dae968d5-630d-4719-8b06-3d107e944401",
    id = name,
  ) => ({ entityType: "ATTRACTION", id, name, parkId, status, queue: { STANDBY: { waitTime } } });
  const STUDIO = "ca888437-ebb4-4d50-aed2-d227f7096968";
  const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
  const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
  const feed = [
    ride("Slow Ride", 70),
    ride("Quick Ride", 5),
    ride("Broken Ride", null, "DOWN", STUDIO),
    ride("Shut Ride", null, "CLOSED", STUDIO),
    ride("Flying Elephants", 35, "OPERATING", undefined, DUMBO),
  ];
  const cardNamed = async (name: string) => {
    const heading = await screen.findByRole("heading", { level: 2, name });
    const card = heading.closest("section");
    if (!card) throw new Error(`The ${name} card is missing`);
    return within(card);
  };
  const queueCard = () => cardNamed("Queue times");
  const rows = (card: Awaited<ReturnType<typeof queueCard>>) =>
    card.getAllByRole("listitem").map((row) => row.textContent);

  it("lists open rides by queue, with the others in their own sections, and filters by park", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ liveData: feed }));
    const user = open("/rides");
    const card = await queueCard();
    await card.findByText("Quick Ride");
    expect(rows(card)).toEqual([
      "Quick RideDisneyland Park5 minHeight limit unknownClosing time unknown",
      "DumboDisneyland Park35 minNo height limitFamily friendlyClosing time unknown",
      "Slow RideDisneyland Park70 minHeight limit unknownClosing time unknown",
    ]);
    expect(rows(await cardNamed("Temporarily down"))).toEqual([
      "Broken RideAdventure WorldHeight limit unknownClosing time unknown",
    ]);
    expect(rows(await cardNamed("Closed"))).toEqual([
      "Shut RideAdventure WorldHeight limit unknownClosing time unknown",
    ]);
    await user.click(screen.getByRole("button", { name: "Adventure World" }));
    expect(card.queryByRole("listitem")).toBeNull();
    expect(card.getByText("No rides are reported open right now.")).toBeVisible();
  });

  const CRUSH = "f0d4b531-e291-471b-9527-00410c2bbd65";
  const star = (name: string) => screen.findByRole("button", { name: `Favourite ${name}` });

  it("puts favourites first, even one the feed does not mention", async () => {
    favourites.choose(CRUSH, true);
    favourites.choose(DUMBO, true);
    vi.stubGlobal("fetch", async () => Response.json({ liveData: feed }));
    open("/rides");
    const card = await queueCard();
    await card.findByRole("heading", { name: "Your favourites" });
    expect(rows(card).slice(0, 2)).toEqual([
      "DumboDisneyland Park35 minNo height limitFamily friendlyClosing time unknown",
      "Quick RideDisneyland Park5 minHeight limit unknownClosing time unknown",
    ]);
    expect(await star("Dumbo")).toHaveAttribute("aria-pressed", "true");
    expect(rows(await cardNamed("Status unknown"))).toEqual([
      "Crush's CoasterAdventure WorldSingle riderPremier Access107 cm or tallerThrill rideParent swapClosing time unknown",
    ]);
  });

  it("filters the rides, and puts the single rider wait beside the normal one", async () => {
    const racer = {
      ...ride("RC Racer", 30, "OPERATING", STUDIO, "15bad9c3-8378-4ac5-ab90-2f8d0ee09d26"),
      queue: { STANDBY: { waitTime: 30 }, SINGLE_RIDER: { waitTime: 10 } },
    };
    vi.stubGlobal("fetch", async () => Response.json({ liveData: [...feed, racer] }));
    const user = open("/rides");
    const card = await queueCard();
    expect(await card.findByText("Single rider 10 min")).toBeVisible();
    expect(card.queryByRole("switch")).toBeNull();
    await user.click(card.getByRole("button", { name: "Filter" }));
    await user.click(card.getByRole("switch", { name: "Single rider (1)" }));
    expect(card.getByText("1 open ride matches.")).toBeVisible();
    expect(rows(card)).toEqual([
      "RC RacerAdventure World30 minSingle rider 10 min120 cm or tallerThrill rideParent swapClosing time unknown",
    ]);
    expect(screen.queryByRole("heading", { name: "Closed" })).toBeNull();
    await user.click(card.getByRole("switch", { name: "No height limit (1)" }));
    expect(card.getByText("No open rides match.")).toBeVisible();
    await user.click(card.getByRole("button", { name: "Filter (2)" }));
    expect(card.getByText("No open rides match.")).toBeVisible();
    await user.click(card.getByRole("button", { name: "Filter (2)" }));
    await user.click(card.getByRole("switch", { name: "No height limit (1)" }));
    await user.click(card.getByRole("switch", { name: "Single rider (1)" }));
    expect(rows(card)).toHaveLength(4);
  });

  it("moves a ride into the favourites and back out as soon as its star is pressed", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ liveData: feed }));
    const user = open("/rides");
    const card = await queueCard();
    const names = () =>
      card.getAllByRole("button", { name: /^Favourite/ }).map((b) => b.getAttribute("aria-label"));
    await star("Slow Ride");
    expect(card.getByText("Tap a ride’s star to keep it here.")).toBeVisible();
    await user.click(await star("Slow Ride"));
    expect(names()).toEqual(["Favourite Slow Ride", "Favourite Quick Ride", "Favourite Dumbo"]);
    expect(await star("Slow Ride")).toHaveAttribute("aria-pressed", "true");
    expect(await star("Slow Ride")).toHaveFocus();
    await user.click(await star("Slow Ride"));
    expect(names()).toEqual(["Favourite Quick Ride", "Favourite Dumbo", "Favourite Slow Ride"]);
    expect(await star("Slow Ride")).toHaveFocus();
  });

  it("shows a ride's Premier Access, height limit, type and closing time", async () => {
    const mountain = {
      ...ride("Big Thunder Mountain", 75, "OPERATING", undefined, BIG_THUNDER),
      queue: {
        STANDBY: { waitTime: 75 },
        PAID_RETURN_TIME: { state: "FINISHED", price: { amount: 1800, currency: "EUR" } },
      },
    };
    const peterPan = {
      ...ride("Peter Pan's Flight", 40),
      queue: {
        STANDBY: { waitTime: 40 },
        PAID_RETURN_TIME: {
          state: "AVAILABLE",
          price: { amount: 1900, currency: "EUR" },
          returnStart: "2030-07-05T18:20:00Z",
          returnEnd: "2030-07-05T19:20:00Z",
        },
      },
    };
    const brokenDown = { ...peterPan, id: "broken down", name: "Broken Ride", status: "DOWN" };
    const schedule = [
      {
        type: "OPERATING",
        openingTime: new Date(Date.now() - 60_000).toISOString(),
        closingTime: new Date(Date.now() + 60_000).toISOString(),
      },
    ];
    vi.stubGlobal("fetch", async (url: string) =>
      Response.json(
        url.endsWith(`${BIG_THUNDER}/schedule`)
          ? { schedule }
          : { liveData: [mountain, peterPan, brokenDown] },
      ),
    );
    open("/rides");
    const card = await queueCard();
    expect(await card.findByText(/^Open until \d\d:\d\d$/)).toBeVisible();
    expect(card.getByText("Premier Access €18, none on sale now")).toBeVisible();
    expect(card.getByText("Premier Access €19, 20:20–21:20")).toBeVisible();
    expect(screen.getByText("Premier Access €19")).toBeVisible();
    expect(card.getByText("102 cm or taller")).toBeVisible();
    expect(card.getByText("Thrill ride")).toBeVisible();
  });

  it("shows a long list in full, with nothing to press", async () => {
    const many = Array.from({ length: 30 }, (_, i) => ride(`Ride ${i}`, i * 5));
    vi.stubGlobal("fetch", async () => Response.json({ liveData: many }));
    open("/rides");
    const card = await queueCard();
    await card.findByText("Ride 29");
    expect(rows(card)).toHaveLength(30);
  });

  it("can be refreshed by hand after a failure, then says it is up to date", async () => {
    const user = open("/rides");
    const card = await queueCard();
    await card.findByText(/aren’t available right now/);
    const refresh = card.getByRole("button", { name: "Refresh queue times" });
    await user.click(refresh);
    expect(await card.findByText(/couldn’t refresh/)).toBeVisible();
    vi.stubGlobal("fetch", async () => Response.json({ liveData: feed }));
    await user.click(refresh);
    expect(await card.findByText("Queue times updated.")).toBeVisible();
    expect(card.getByText("Quick Ride")).toBeVisible();
    await user.click(refresh);
    expect(await card.findByText(/Already up to date/)).toBeVisible();
  });

  it("says when live queues return once the parks have closed", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 0, 5, 22), toFake: ["Date"] });
    const day = (date: string) => [
      {
        type: "EXTRA_HOURS",
        openingTime: `${date}T08:00:00+01:00`,
        closingTime: `${date}T09:00:00+01:00`,
      },
      {
        type: "OPERATING",
        openingTime: `${date}T09:00:00+01:00`,
        closingTime: `${date}T22:00:00+01:00`,
      },
    ];
    const schedule = [...day("2030-01-05"), ...day("2030-01-06")];
    const parks = ["dae968d5-630d-4719-8b06-3d107e944401", STUDIO].map((id) => ({ id, schedule }));
    const liveData = [ride("Shut Ride", null, "CLOSED"), ride("Forgotten Ride", null)];
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return Response.json({ parks, liveData, schedule });
    });
    open("/rides");
    const card = await queueCard();
    expect(await card.findByText("The parks are closed.")).toBeVisible();
    expect(card.getByText(/start again at 07:30\. Checked at 23:00\./)).toBeVisible();
    expect(rows(await cardNamed("Closed"))).toEqual([
      "Forgotten RideDisneyland ParkHeight limit unknown",
      "Shut RideDisneyland ParkHeight limit unknown",
    ]);
    expect(asked.filter((url) => url.endsWith("/schedule"))).toEqual([PARK_HOURS_URL]);
    vi.useRealTimers();
  });

  it("says so when the queues cannot be fetched", async () => {
    open("/rides");
    const card = await queueCard();
    expect(await card.findByText(/aren’t available right now/)).toBeVisible();
    expect(card.queryByRole("listitem")).toBeNull();
  });
});

describe("Today", () => {
  const CASEYS = "d5c26c67-691b-4250-985f-fdda5e5ac233";
  const HYPERION = "2683a803-03c4-48b6-9bbd-a7298400a675";
  const STAND = "ef54a7f3-8276-4879-a431-0b9f9219ac78";
  const DISNEYLAND = "dae968d5-630d-4719-8b06-3d107e944401";
  const child = (id: string, name: string) => ({
    id,
    name,
    entityType: "RESTAURANT",
    parentId: DISNEYLAND,
  });
  const restaurantsCard = async () => {
    const section = (await screen.findByRole("heading", { name: "Restaurants" })).closest(
      "section",
    );
    if (!section) throw new Error("No Restaurants card");
    return within(section);
  };

  it("lists both parks and says when restaurant hours cannot be read", async () => {
    open("/today");
    expect(screen.getByText("Disneyland Park")).toBeVisible();
    expect(screen.getByText("Adventure World")).toBeVisible();
    const card = await restaurantsCard();
    expect(await card.findByText(/opening hours in the parks are not available/)).toBeVisible();
  });

  it("lists Disney Village without claiming its hours", async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 30, 12, 0), toFake: ["Date"] });
    const user = open("/today");
    const card = await restaurantsCard();
    await user.click(
      await card.findByRole("button", {
        name: /^Disney Village 15 with no hours listed · 1 closed/,
      }),
    );
    expect(card.getByText("Annette's Diner").closest("li")).toHaveTextContent("Being refurbished");
    expect(card.getByText("Casa Giulia")).toBeVisible();
    expect(card.queryByText(/^Open/)).not.toBeInTheDocument();
    expect(card.getByRole("link", { name: "See the official page" })).toBeVisible();
    vi.useRealTimers();
  });

  it("lists the hotels' restaurants under each hotel, with their menus", async () => {
    const user = open("/today");
    const card = await restaurantsCard();
    await user.click(
      await card.findByRole("button", { name: "Disney hotels 22 places in 7 hotels" }),
    );
    expect(card.queryByText("La Cantina")).not.toBeInTheDocument();
    await user.click(card.getByRole("button", { name: "Hotel Santa Fe 3 places to eat or drink" }));
    expect(card.getByText("La Cantina")).toBeVisible();
    await user.click(card.getByRole("button", { name: /^La Cantina .*See menu$/ }));
    expect(await screen.findByRole("dialog", { hidden: true })).toHaveTextContent(
      "Adult breakfast",
    );
    expect(screen.queryByText("Starbucks at Hotel Cheyenne")).not.toBeInTheDocument();
  });

  it("groups restaurants by land and type, opens the first land and unfolds the others", async () => {
    const [firstAdult, secondAdult] = newTrip.plan.party;
    if (!firstAdult || !secondAdult) throw new Error("A new trip starts with two adults");
    const child5 = { ...firstAdult, id: "child-1", kind: "child" as const, ageYears: 5 };
    saveTrip({
      ...newTrip,
      stage: "own",
      plan: { ...newTrip.plan, party: [firstAdult, secondAdult, child5] },
    });
    vi.useFakeTimers({ now: Date.UTC(2030, 0, 9, 9, 0), toFake: ["Date"] });
    const answers: Record<string, unknown> = {
      "/children": {
        children: [
          child(CASEYS, "Example Corner"),
          child(HYPERION, "Example Café – a long subtitle"),
          child(STAND, "Example Stand"),
        ],
      },
      [`${CASEYS}/schedule`]: {
        schedule: [
          {
            type: "OPERATING",
            openingTime: "2030-01-09T11:00:00+01:00",
            closingTime: "2030-01-09T21:00:00+01:00",
          },
        ],
      },
      [`${HYPERION}/schedule`]: {
        schedule: [
          {
            type: "OPERATING",
            openingTime: "2030-01-10T11:00:00+01:00",
            closingTime: "2030-01-10T21:00:00+01:00",
          },
        ],
      },
      [`${STAND}/schedule`]: { schedule: [] },
    };
    vi.stubGlobal("fetch", async (url: string) => {
      const key = Object.keys(answers).find((end) => url.endsWith(end));
      if (!key) throw new Error("Tests have no network");
      return Response.json(answers[key]);
    });
    const user = open("/today");
    const card = await restaurantsCard();
    expect(
      await card.findByRole("button", {
        name: "Main Street, U.S.A. First opens 11:00 · Quick service",
      }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(card.getByRole("listitem")).toHaveTextContent(
      "Example Corner €€€Price 1 out of 3, · Hot dogs Opens soon, 11:00 See menu",
    );
    await user.click(
      card.getByRole("button", {
        name: "Discoveryland 1 with no hours listed · 1 closed · Quick service, snacks",
      }),
    );
    expect(card.getAllByRole("listitem")[1]).toHaveTextContent(
      "Example Café €€€Price 1 out of 3, · Burgers, nuggets and salads Closed all day See menu",
    );
    expect(
      card.getAllByRole("heading", { level: 4 }).map(({ textContent }) => textContent),
    ).toEqual(["Quick service", "Quick service", "Snacks and kiosks"]);
    expect(card.getByText("Example Stand").closest("li")).toHaveTextContent("No hours listed");
    expect(card.getAllByRole("button", { name: /See menu$/ })).toHaveLength(3);
    await user.click(card.getByRole("button", { name: /^Example Café/ }));
    const menu = within(await screen.findByRole("dialog", { hidden: true }));
    expect(
      menu.getByText("Plant-based burger", { selector: "li *" }).closest("li"),
    ).toHaveTextContent("Plant-based burger vegan €12");
    expect(menu.getByText("Rough cost for your group").closest("section")).toHaveTextContent(
      "About €40.50 to €45.502 adults €30 to €351 child €10.50",
    );
    expect(menu.getByText("Open the official menu (PDF, new tab)")).toHaveAttribute(
      "target",
      "_blank",
    );
    expect(menu.queryByText("Small chicken burger")).not.toBeInTheDocument();
    await user.click(menu.getByRole("tab", { name: "Children", hidden: true }));
    expect(menu.getByRole("tabpanel", { name: "Children", hidden: true })).toHaveTextContent(
      "Small chicken burger",
    );
    expect(menu.queryByText("Plant-based burger")).not.toBeInTheDocument();
    await user.click(menu.getByRole("tab", { name: "Drinks", hidden: true }));
    expect(menu.getByRole("heading", { name: "Drinks", hidden: true })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("keeps a menu with nothing for children on one page", async () => {
    const user = open("/today");
    const card = await restaurantsCard();
    await user.click(await card.findByRole("button", { name: /^Disney hotels/ }));
    await user.click(card.getByRole("button", { name: /^Newport Bay/ }));
    await user.click(card.getByRole("button", { name: /^Captain's Quarters/ }));
    const menu = within(await screen.findByRole("dialog", { hidden: true }));
    expect(menu.queryByRole("tab", { hidden: true })).not.toBeInTheDocument();
    expect(menu.getByText("Drinks")).toBeInTheDocument();
  });
});

describe("Restaurants from the live feed", () => {
  it("asks for no restaurant's own hours when the live feed has them", async () => {
    vi.useFakeTimers({ now: Date.UTC(2030, 0, 9, 11, 0), toFake: ["Date"] });
    const caseys = {
      id: "d5c26c67-691b-4250-985f-fdda5e5ac233",
      name: "Example Corner",
      entityType: "RESTAURANT",
      parentId: "dae968d5-630d-4719-8b06-3d107e944401",
    };
    const today = {
      type: "OPERATING",
      startTime: "2030-01-09T11:00:00+01:00",
      endTime: "2030-01-09T21:00:00+01:00",
    };
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return Response.json({
        children: [caseys],
        liveData: [{ ...caseys, status: "OPERATING", operatingHours: [today] }],
      });
    });
    open("/today");
    expect(
      await screen.findByRole("button", { name: /^Main Street, U.S.A. 1 open now/ }),
    ).toBeInTheDocument();
    expect(asked.filter((url) => url.includes(caseys.id))).toEqual([]);
    vi.useRealTimers();
  });

  it.each([
    ["REFURBISHMENT", null, "1 closed", "Being refurbished"],
    ["CLOSED", null, "1 closed", "Closed all day"],
    ["CLOSED", ["09:00", "11:00"], "1 closed", "Closed at 11:00"],
    ["CLOSED", ["11:00", "21:00"], "1 closed", "Not open right now"],
    ["CLOSED", ["12:30", "21:00"], "First opens 12:30", "Opens soon, 12:30"],
    ["CLOSED", ["18:00", "21:00"], "First opens 18:00", "Opens 18:00"],
    ["OPERATING", ["11:00", "21:00"], "1 open now", "Open until 21:00"],
  ] as const)("says in words when a %s place has hours %j", async (status, hours, land, row) => {
    vi.useFakeTimers({ now: Date.UTC(2030, 0, 9, 11, 0), toFake: ["Date"] });
    const at = (time: string) => `2030-01-09T${time}:00+01:00`;
    const place = (id: string, name: string) => ({
      id,
      name,
      entityType: "RESTAURANT",
      parentId: "dae968d5-630d-4719-8b06-3d107e944401",
    });
    const caseys = place("d5c26c67-691b-4250-985f-fdda5e5ac233", "Example Corner");
    const hyperion = place("2683a803-03c4-48b6-9bbd-a7298400a675", "Example Café");
    const period = ([from, to]: readonly [string, string]) => [
      { type: "OPERATING", startTime: at(from), endTime: at(to) },
    ];
    vi.stubGlobal("fetch", async () =>
      Response.json({
        children: [caseys, hyperion],
        liveData: [
          { ...caseys, status, operatingHours: hours ? period(hours) : [] },
          { ...hyperion, status: "OPERATING", operatingHours: period(["11:00", "21:00"]) },
        ],
      }),
    );
    open("/today");
    expect(
      await screen.findByRole("button", { name: `Main Street, U.S.A. ${land} · Quick service` }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Example Corner/ })).toHaveTextContent(row);
    vi.useRealTimers();
  });
});

describe("Booking a table on the day", () => {
  const FIRST = "2030-01-09";
  const NEXT = "2030-01-10";
  const at = (time: string) => `${FIRST}T${time}:00+01:00`;
  const place = (id: string, name: string, status: string, hours?: [string, string]) => ({
    id,
    name,
    entityType: "RESTAURANT",
    parentId: "dae968d5-630d-4719-8b06-3d107e944401",
    status,
    operatingHours: hours
      ? [{ type: "OPERATING", startTime: at(hours[0]), endTime: at(hours[1]) }]
      : [],
  });
  const walts = place("ca17a056-3f23-41d2-babb-af6b178a9456", "Walt's", "REFURBISHMENT");
  const silverSpur = place("222aa656-ac33-457c-8193-7c625949f40e", "Silver Spur", "CLOSED");
  const captainJacks = place("8598d1c9-9693-4b10-a7a8-50077ba62a3f", "Captain Jack's", "CLOSED", [
    "18:00",
    "22:00",
  ]);
  const waltsOn = (day: string) => ({
    id: "dinner",
    kind: "meal" as const,
    title: "Walt's",
    placeId: "walts",
    areaId: "main-street",
    startsAt: parisTimeToInstant(day, "19:00"),
    durationMinutes: 60,
    arrivalBufferMinutes: 10,
    partySize: null,
  });
  const openTrip = (bookings: ReturnType<typeof waltsOn>[] = []) => {
    vi.useFakeTimers({ now: Date.UTC(2030, 0, 9, 11, 0), toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    const feed = [walts, silverSpur, captainJacks];
    vi.stubGlobal("fetch", async () => Response.json({ children: feed, liveData: feed }));
    saveTrip({
      ...sampleTrip,
      plan: { ...sampleTrip.plan, dates: { first: FIRST, last: NEXT }, bookings },
    });
    return open("/trip");
  };
  const restaurantsOffered = async (user: User) => {
    await user.click(screen.getByRole("combobox", { name: "Restaurant" }));
    const options = await screen.findAllByRole("option", { hidden: true });
    const names = options.map(({ textContent }) => textContent);
    await user.keyboard("{Escape}");
    return names;
  };
  const offeredOn = async (day: string) => {
    const user = openTrip();
    await user.click(await screen.findByRole("button", { name: `Add to ${formatDay(day)}` }));
    await user.click(await screen.findByRole("button", { name: "Table", hidden: true }));
    const names = await restaurantsOffered(user);
    cleanup();
    return names;
  };

  it("leaves out places closed all day, but only for today", async () => {
    const later = await offeredOn(NEXT);
    const today = await offeredOn(FIRST);
    expect(later).toContain("Captain Jack's");
    expect(later.filter((name) => !today.includes(name))).toEqual([
      "Silver Spur Steakhouse",
      "Walt's",
    ]);
  });

  it("asks for another place when a table moves to a day its restaurant is closed", async () => {
    const user = openTrip([waltsOn(NEXT)]);
    await user.click(await screen.findByRole("button", { name: /^Walt's .*Change$/ }));
    await choose(user, "Day", formatDay(FIRST));
    const restaurant = screen.getByRole("combobox", { name: "Restaurant" });
    expect(restaurant).toHaveAccessibleDescription(
      "Walt's is closed today. Choose another restaurant or day.",
    );
    await user.click(screen.getByRole("button", { name: "Save booking" }));
    expect(restaurant).toHaveFocus();
    expect(loadTrip().plan.bookings).toEqual([waltsOn(NEXT)]);
  });

  it("keeps a table already booked at a place that is closed today", async () => {
    const user = openTrip([waltsOn(FIRST)]);
    await user.click(await screen.findByRole("button", { name: /^Walt's .*Change$/ }));
    expect(await restaurantsOffered(user)).toContain("Walt's");
    await pickTime(user, "Starts at", "20:00");
    await user.click(screen.getByRole("button", { name: "Save booking" }));
    expect(loadTrip().plan.bookings).toMatchObject([
      { placeId: "walts", startsAt: parisTimeToInstant(FIRST, "20:00") },
    ]);
  });
});

describe("Signing in", () => {
  const person = {
    email: "alex@example.com",
    name: "Alex Example",
    isAppOwner: false,
    canCreateTrips: true,
  };
  const answer = (status: number, body: unknown) =>
    vi.stubGlobal("fetch", async (url: string) => {
      if (url !== "/api/me") throw new Error("Tests have no network");
      return Response.json(body, { status });
    });
  const accountButton = () =>
    screen.queryByRole("button", { name: "Your account and trips, Alex Example" });

  it("never calls the server for someone who hasn't signed in", async () => {
    const asked = vi.fn((_url: string) => Promise.reject(new Error("Tests have no network")));
    vi.stubGlobal("fetch", asked);
    open("/trip");
    await screen.findByRole("heading", { level: 1, name: "Trip" });
    expect(asked.mock.calls.filter(([url]) => url.startsWith("/api"))).toEqual([]);
    expect(accountButton()).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Sign in" }));
    const panel = await screen.findByRole("dialog", { hidden: true });
    expect(within(panel).getByText("Only for people who have been invited.")).toBeInTheDocument();
    expect(within(panel).getByText("Sign in with Google")).toBeInTheDocument();
  });

  it.each([
    ["mentions", sampleTrip, 1],
    ["doesn't mention", newTrip, 0],
  ])("%s the trip on this device when signed in", async (_, trip, times) => {
    saveTrip(trip);
    answer(200, person);
    open("/sign-in");
    await screen.findByText("Signed in as alex@example.com");
    expect(screen.queryAllByText(/only on this device/)).toHaveLength(times);
  });

  it.each([
    [503, "Signing in isn't switched on yet."],
    [500, /We can't reach the sign-in service/],
    [403, "Ask whoever invited you if you think this is a mistake."],
  ])("explains an answer of %i", async (status, words) => {
    answer(status, { error: "example" });
    open("/sign-in");
    expect(await screen.findByText(words)).toBeVisible();
  });

  it("explains a sign-in that went wrong, and lets them try again", async () => {
    answer(401, { error: "signed-out" });
    open("/sign-in?error=server-error");
    expect(screen.getByRole("heading", { name: "Signing in didn't work" })).toBeVisible();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
    expect(await screen.findByText(/We couldn't open Google's sign-in/)).toBeVisible();
  });

  it("remembers someone without signal, and forgets them once access is removed", async () => {
    answer(200, person);
    open("/sign-in");
    expect(await screen.findByText("Signed in as alex@example.com")).toBeVisible();
    expect(accountButton()).toBeVisible();

    cleanup();
    forgetAccount();
    vi.stubGlobal("fetch", () => Promise.reject(new Error("Tests have no network")));
    open("/app");
    expect(accountButton()).toBeVisible();

    cleanup();
    forgetAccount();
    answer(403, { error: "access-removed" });
    open("/app");
    await waitFor(() => expect(accountButton()).not.toBeInTheDocument());
  });
});
