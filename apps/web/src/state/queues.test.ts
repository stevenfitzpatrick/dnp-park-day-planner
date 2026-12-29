import { describe, expect, it } from "vitest";
import { feedIdByRide, notRideIds } from "../data/ride-feed.ts";
import { arrangeQueues, queuesNow, waitLength } from "./queues.ts";
import { parseResort } from "./resort-live.ts";

const NOW = Date.UTC(2030, 0, 5, 12);
const MINUTE = 60_000;
const ago = (minutes: number) => new Date(NOW - minutes * MINUTE).toISOString();
const ride = (changes: object = {}) => ({
  entityType: "ATTRACTION",
  id: "ride",
  name: "Example Ride",
  parkId: "dae968d5-630d-4719-8b06-3d107e944401",
  status: "OPERATING",
  queue: { STANDBY: { waitTime: 25 } },
  lastUpdated: ago(10),
  ...changes,
});
const read = (...liveData: object[]) => queuesNow(parseResort({ liveData }, NOW), NOW);

describe("reading the queues", () => {
  it("understands an open ride", () => {
    expect(read(ride())).toEqual({
      status: "known",
      checkedAt: NOW,
      rides: [
        {
          id: "ride",
          name: "Example Ride",
          parkId: "disneyland-park",
          status: "open",
          waitMinutes: 25,
          premierAccess: null,
        },
      ],
    });
  });

  it.each([
    ["DOWN", "down"],
    ["CLOSED", "closed"],
    ["REFURBISHMENT", "refurbishment"],
    ["SOMETHING_NEW", "unknown"],
    [null, "unknown"],
  ])("reads %s as %s, without a wait", (status, expected) => {
    expect(read(ride({ status }))).toMatchObject({
      rides: [{ status: expected, waitMinutes: null }],
    });
  });

  it.each([
    ["no queue at all", null],
    ["no standby queue", { SINGLE_RIDER: { waitTime: 5 } }],
    ["an empty wait", { STANDBY: { waitTime: null } }],
    ["a wait that makes no sense", { STANDBY: { waitTime: -5 } }],
  ])("keeps the wait unknown, not zero, with %s", (_, queue) => {
    expect(read(ride({ queue }))).toMatchObject({ rides: [{ status: "open", waitMinutes: null }] });
  });

  it.each([
    ["AVAILABLE", "available"],
    ["TEMP_FULL", "full"],
    ["FINISHED", "finished"],
    ["SOMETHING_NEW", null],
  ])("reads Premier Access that is %s, even without a standby wait", (state, expected) => {
    expect(read(ride({ queue: { PAID_RETURN_TIME: { state } } }))).toMatchObject({
      rides: [{ waitMinutes: null, premierAccess: expected }],
    });
  });

  it("keeps a real wait of zero", () => {
    expect(read(ride({ queue: { STANDBY: { waitTime: 0 } } }))).toMatchObject({
      rides: [{ waitMinutes: 0 }],
    });
  });

  it("tidies names", () => {
    expect(read(ride({ name: "Example Ride®, presented by Someone" }))).toMatchObject({
      rides: [{ name: "Example Ride" }],
    });
  });

  it("leaves out shows, walk-throughs and entries it cannot read", () => {
    const [walkThrough] = notRideIds;
    expect(
      read(ride(), ride({ entityType: "SHOW" }), ride({ id: walkThrough }), ride({ name: null })),
    ).toMatchObject({ rides: [{ id: "ride" }] });
  });

  it.each([
    ["an error message", { error: "Limit" }],
    ["no rides", { liveData: [] }],
  ])("is unknown with %s", (_, body) => {
    expect(queuesNow(parseResort(body, NOW), NOW)).toEqual({ status: "unknown" });
  });

  it("hides waits once they are over 20 minutes old", () => {
    const live = parseResort({ liveData: [ride()] }, NOW);
    expect(queuesNow(live, NOW + 20 * MINUTE).status).toBe("known");
    expect(queuesNow(live, NOW + 21 * MINUTE).status).toBe("unknown");
  });

  it("does not trust open rides when nothing has changed for over an hour", () => {
    expect(read(ride({ lastUpdated: ago(61) })).status).toBe("unknown");
    expect(read(ride({ lastUpdated: ago(300) }), ride({ id: "other" })).status).toBe("known");
    expect(read(ride({ lastUpdated: ago(300), status: "CLOSED" })).status).toBe("known");
  });
});

it.each([
  [0, "short"],
  [20, "short"],
  [25, "medium"],
  [45, "medium"],
  [50, "long"],
])("calls a wait of %s minutes %s", (minutes, length) => {
  expect(waitLength(minutes)).toBe(length);
});

describe("arranging the queues", () => {
  const queue = (id: string, waitMinutes: number | null, changes: object = {}) => ({
    id,
    name: id,
    parkId: "disneyland-park",
    status: "open" as const,
    waitMinutes,
    premierAccess: null,
    ...changes,
  });
  const dumbo = { id: "dumbo", name: "Dumbo", parkId: "disneyland-park" };
  const crush = { id: "crush", name: "Crush's Coaster", parkId: "adventure-world" };
  const arrange = (changes: Partial<Parameters<typeof arrangeQueues>[0]>) =>
    arrangeQueues({
      queues: [],
      rides: [dumbo, crush],
      favouriteIds: [],
      parkId: null,
      ...changes,
    });

  it("puts the shortest wait first, then unknown waits, then rides that are not open", () => {
    const { others } = arrange({
      queues: [
        queue("unknown", null, { status: "unknown" }),
        queue("closed", null, { status: "closed" }),
        queue("no-wait-given", null),
        queue("long", 60),
        queue("down", null, { status: "down" }),
        queue("short", 5),
      ],
    });
    expect(others.map(({ id }) => id)).toEqual([
      "short",
      "long",
      "no-wait-given",
      "down",
      "closed",
      "unknown",
    ]);
  });

  it("lifts favourites out of the list, keeping one the feed leaves out", () => {
    const { favourites, others } = arrange({
      queues: [queue("other", 5), queue(feedIdByRide.dumbo ?? "", 35)],
      favouriteIds: ["crush", "dumbo"],
    });
    expect(favourites).toMatchObject([
      { name: "Dumbo", waitMinutes: 35 },
      { name: "Crush's Coaster", status: "unknown", waitMinutes: null },
    ]);
    expect(others.map(({ id }) => id)).toEqual(["other"]);
  });

  it("filters favourites and other rides by park", () => {
    const { favourites, others } = arrange({
      queues: [queue("here", 5, { parkId: "adventure-world" }), queue("there", 5)],
      favouriteIds: ["crush", "dumbo"],
      parkId: "adventure-world",
    });
    expect(favourites.map(({ name }) => name)).toEqual(["Crush's Coaster"]);
    expect(others.map(({ id }) => id)).toEqual(["here"]);
  });
});
