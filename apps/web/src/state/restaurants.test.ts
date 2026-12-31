import { describe, expect, it } from "vitest";
import { parseResort, type ResortLive } from "./resort-live.ts";
import {
  askForRestaurantHours,
  hoursFromLiveFeed,
  liveFeedHasHoursFor,
  parseRestaurantHours,
  parseRestaurantList,
  restaurantsOnDay,
  villageOnDay,
} from "./restaurants.ts";

const DISNEYLAND = "dae968d5-630d-4719-8b06-3d107e944401";
const ADVENTURE_WORLD = "ca888437-ebb4-4d50-aed2-d227f7096968";
const CASEYS = "d5c26c67-691b-4250-985f-fdda5e5ac233";
const HYPERION = "2683a803-03c4-48b6-9bbd-a7298400a675";
const at = (time: string, day = "2030-01-09") => new Date(`${day}T${time}:00+01:00`).toISOString();
const open = (from: string, until: string, day?: string) => ({
  opensAt: at(from, day),
  closesAt: at(until, day),
});
const place = (id: string, periods: ReturnType<typeof open>[], land = "Fantasyland") => ({
  id,
  name: `Example ${id}`,
  land,
  type: "quick" as const,
  periods,
});
const liveAt = (time: string, statuses: Record<string, string>): ResortLive =>
  parseResort(
    {
      liveData: Object.entries(statuses).map(([id, status]) => ({
        entityType: "RESTAURANT",
        id,
        status,
      })),
    },
    Date.parse(at(time)),
  );
const noLive: ResortLive = { status: "unknown" };
const states = (onDay: ReturnType<typeof restaurantsOnDay>) =>
  onDay?.flatMap(({ types }) =>
    types.flatMap(({ restaurants }) => restaurants.map(({ id, state }) => `${id}: ${state.kind}`)),
  );

describe("reading restaurant hours", () => {
  const children = {
    children: [
      { id: CASEYS, name: "Example Corner", entityType: "RESTAURANT", parentId: DISNEYLAND },
      { id: HYPERION, name: "Café – a subtitle", entityType: "RESTAURANT", parentId: DISNEYLAND },
      { id: "new", name: "New Place", entityType: "RESTAURANT", parentId: DISNEYLAND },
      { id: "diner", name: "Diner", entityType: "RESTAURANT", parentId: ADVENTURE_WORLD },
      { id: "ride", name: "Ride", entityType: "ATTRACTION", parentId: DISNEYLAND },
      { id: "far", name: "Far Away", entityType: "RESTAURANT", parentId: "another-park" },
    ],
  };
  const ask = async (url: string) => {
    if (url.endsWith("/children")) return children;
    if (url.includes("/diner/")) throw new Error("Not found");
    return { schedule: [] };
  };

  it("gives each restaurant its land and type, and names any it could not check", async () => {
    const hours = parseRestaurantHours(await askForRestaurantHours(ask), 1);
    if (hours.status !== "known") throw new Error("Expected known hours");
    expect(hours.restaurants.map(({ name, land, type }) => [name, land, type])).toEqual([
      ["Example Corner", "Main Street, U.S.A.", "quick"],
      ["Café", "Discoveryland", "quick"],
      ["New Place", "Elsewhere in Disneyland Park", "other"],
    ]);
    expect(hours.missingNames).toEqual(["Diner"]);
  });

  it("is unknown when nothing could be read", async () => {
    expect(parseRestaurantHours(null, 1)).toEqual({ status: "unknown" });
    expect(parseRestaurantHours([], 1)).toEqual({ status: "unknown" });
  });
});

describe("restaurants on a day", () => {
  const today = "2030-01-09";
  const restaurants = [
    place("finished", [open("09:00", "11:00")]),
    place("later", [open("14:00", "20:00")]),
    place("soon", [open("13:00", "20:00")]),
    place("open", [open("09:00", "20:00")]),
    place("winter", [open("09:00", "20:00", "2030-01-10")]),
    place("works", []),
    place("stand", []),
  ];

  it("lists open places first and closed ones last, apart from places with no hours", () => {
    const onDay = restaurantsOnDay(
      restaurants,
      liveAt("12:00", { works: "REFURBISHMENT" }),
      today,
      at("12:00"),
    );
    expect(states(onDay)).toEqual([
      "open: open",
      "soon: soon",
      "later: later",
      "finished: finished",
      "winter: closed",
      "works: refurbishment",
    ]);
    expect(onDay?.[0]?.types[0]?.withoutHours).toMatchObject([{ name: "Example stand" }]);
  });

  it("groups a land by type, sit-down places first and snacks last", () => {
    const hours = [open("09:00", "20:00")];
    const onDay = restaurantsOnDay(
      [
        { ...place("kiosk", []), type: "snacks" },
        { ...place("counter", hours), type: "quick" },
        { ...place("waiter", hours), type: "table" },
      ],
      noLive,
      today,
      at("12:00"),
    );
    expect(onDay?.map(({ types }) => types.map(({ type }) => type))).toEqual([
      ["table", "quick", "snacks"],
    ]);
  });

  it("shows only planned hours on a later day", () => {
    const onDay = restaurantsOnDay(restaurants, noLive, "2030-01-10", at("12:00"));
    expect(states(onDay)).toEqual([
      "winter: planned",
      "finished: closed",
      "later: closed",
      "open: closed",
      "soon: closed",
    ]);
  });

  it("does not call every restaurant closed when a day has no hours published", () => {
    expect(restaurantsOnDay(restaurants, noLive, "2030-03-01", at("12:00"))).toBeNull();
  });

  it("believes a closed report only once the feed has had time to catch up", () => {
    const first = place("open", [open("09:00", "20:00")]);
    const reported = (time: string) =>
      states(restaurantsOnDay([first], liveAt(time, { open: "CLOSED" }), today, at(time)));
    expect(reported("09:10")).toEqual(["open: open"]);
    expect(reported("09:15")).toEqual(["open: not-open-now"]);
  });

  it("counts a place as opening soon from an hour before it opens", () => {
    const lunch = place("lunch", [open("12:00", "20:00")]);
    const stateAt = (time: string) => states(restaurantsOnDay([lunch], noLive, today, at(time)));
    expect(stateAt("10:59")).toEqual(["lunch: later"]);
    expect(stateAt("11:00")).toEqual(["lunch: soon"]);
    expect(stateAt("12:00")).toEqual(["lunch: open"]);
  });

  it("keeps a restaurant open past midnight until its hours end", () => {
    const late = place("late", [
      { opensAt: at("11:00"), closesAt: at("00:30", "2030-01-10") },
      open("11:00", "21:00", "2030-01-10"),
    ]);
    const stateAt = (time: string) =>
      states(restaurantsOnDay([late], noLive, "2030-01-10", at(time, "2030-01-10")));
    expect(stateAt("00:10")).toEqual(["late: open"]);
    expect(stateAt("00:40")).toEqual(["late: later"]);
  });
});

describe("today's hours from the live feed", () => {
  const today = "2030-01-09";
  const restaurant = (id: string, status: string, operatingHours?: object[]) => ({
    entityType: "RESTAURANT",
    id,
    status,
    ...(operatingHours && { operatingHours }),
  });
  const hours = (type = "OPERATING", day = today) => ({
    type,
    startTime: `${day}T09:00:00+01:00`,
    endTime: `${day}T20:00:00+01:00`,
  });
  const liveWith = (...liveData: object[]) => {
    const live = parseResort({ liveData }, Date.parse(at("12:00")));
    if (live.status !== "known") throw new Error("Expected a known feed");
    return live;
  };

  it("needs only the list of restaurants besides the feed", () => {
    const list = parseRestaurantList(
      {
        children: [CASEYS, HYPERION, "stand"].map((id) => ({
          id,
          name: `Example ${id}`,
          entityType: "RESTAURANT",
          parentId: DISNEYLAND,
        })),
      },
      1,
    );
    const live = liveWith(
      restaurant(CASEYS, "OPERATING", [hours()]),
      restaurant(HYPERION, "CLOSED"),
    );
    const read = hoursFromLiveFeed(list, live);
    if (read.status !== "known") throw new Error("Expected known hours");
    const onDay = restaurantsOnDay(read.restaurants, live, today, at("12:00"));
    expect(states(onDay)).toEqual([`${CASEYS}: open`, `${HYPERION}: closed`]);
    expect(
      onDay?.flatMap(({ types }) => types.flatMap(({ withoutHours }) => withoutHours)),
    ).toMatchObject([{ id: "stand" }]);
  });

  it.each([
    ["has today's hours", liveWith(restaurant(CASEYS, "CLOSED", [hours()])), true],
    [
      "still has yesterday's hours",
      liveWith(restaurant(CASEYS, "CLOSED", [hours("OPERATING", "2030-01-08")])),
      false,
    ],
    ["lists no hours", liveWith(restaurant(CASEYS, "CLOSED")), false],
    [
      "lists hours we can't read",
      liveWith(restaurant(CASEYS, "CLOSED", [{ type: "OPERATING", startTime: "soon" }])),
      false,
    ],
    ["is unavailable", noLive, false],
  ])("is used only when the feed %s", (_, live, isUsed) => {
    expect(liveFeedHasHoursFor(live, today)).toBe(isUsed);
  });
});

describe("Disney Village", () => {
  const dinersOn = (day: string) => villageOnDay(day).types.find(({ type }) => type === "table");

  it("shows Annette's Diner as being refurbished only until it may reopen", () => {
    expect(states([villageOnDay("2027-02-28")])).toEqual(["Annette's Diner: refurbishment"]);
    expect(dinersOn("2027-02-28")?.withoutHours.map(({ name }) => name)).not.toContain(
      "Annette's Diner",
    );
    expect(states([villageOnDay("2027-03-01")])).toEqual([]);
    expect(dinersOn("2027-03-01")?.withoutHours.map(({ name }) => name)).toContain(
      "Annette's Diner",
    );
  });
});
