import { describe, expect, it } from "vitest";
import { notRideIds } from "./catalog/ride-feed.ts";
import { arrangeRides, queuesNow, waitLength } from "./queues.ts";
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
          singleRider: null,
          statusSince: NOW - 10 * MINUTE,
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
      rides: [{ waitMinutes: null, premierAccess: expected && { sale: expected } }],
    });
  });

  const slot = {
    returnStart: "2026-12-31T20:20:00+01:00",
    returnEnd: "2026-12-31T21:20:00+01:00",
  };
  const nextSlot = { startsAt: "2026-12-31T19:20:00.000Z", endsAt: "2026-12-31T20:20:00.000Z" };
  const price = { amount: 2300, currency: "EUR" };
  it.each([
    ["a price and a slot", { price, ...slot }, { priceEuros: 23, nextSlot }],
    ["no price", { price: null, ...slot }, { priceEuros: null, nextSlot }],
    ["a price in another currency", { price: { ...price, currency: "USD" } }, { priceEuros: null }],
    ["half a slot", { price, ...slot, returnEnd: null }, { priceEuros: 23, nextSlot: null }],
    ["a slot that makes no sense", { price, ...slot, returnStart: "soon" }, { nextSlot: null }],
    ["a slot left over after selling out", { state: "FINISHED", ...slot }, { nextSlot: null }],
  ])("reads Premier Access with %s", (_, sold, premierAccess) => {
    const queue = { PAID_RETURN_TIME: { state: "AVAILABLE", ...sold } };
    expect(read(ride({ queue }))).toMatchObject({ rides: [{ premierAccess }] });
  });

  it.each([
    ["a wait", { waitTime: 10 }, { waitMinutes: 10 }],
    ["no wait", { waitTime: null }, { waitMinutes: null }],
    ["a wait that makes no sense", { waitTime: -5 }, { waitMinutes: null }],
  ])("reads a single rider queue with %s", (_, SINGLE_RIDER, singleRider) => {
    expect(read(ride({ queue: { SINGLE_RIDER } }))).toMatchObject({ rides: [{ singleRider }] });
  });

  it("drops the single rider wait of a ride that isn't open", () => {
    const queue = { SINGLE_RIDER: { waitTime: 10 } };
    expect(read(ride({ status: "DOWN", queue }))).toMatchObject({
      rides: [{ singleRider: { waitMinutes: null } }],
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

  it("uses the popular English name for a ride we know, whatever the feed calls it", () => {
    const pinocchio = "594dabd8-ddc1-4835-aafa-f654e10ed2db";
    expect(read(ride({ id: pinocchio, name: "Les Voyages de Pinocchio" }))).toMatchObject({
      rides: [{ name: "Pinocchio's Daring Journey" }],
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

describe("arranging the rides", () => {
  const queue = (id: string, waitMinutes: number | null, changes: object = {}) => ({
    id,
    name: id,
    parkId: "disneyland-park",
    status: "open" as const,
    waitMinutes,
    premierAccess: null,
    singleRider: null,
    statusSince: null,
    ...changes,
  });
  const dumbo = { id: "dumbo", name: "Dumbo", parkId: "disneyland-park" };
  const crush = { id: "crush", name: "Crush's Coaster", parkId: "adventure-world" };
  const dumboFeedId = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
  const crushFeedId = "f0d4b531-e291-471b-9527-00410c2bbd65";
  const arrange = (changes: Partial<Parameters<typeof arrangeRides>[0]>) =>
    arrangeRides({
      queues: [],
      rides: [dumbo, crush],
      favouriteIds: [],
      parkId: null,
      ...changes,
    });

  const ids = (rides: { id: string }[]) => rides.map(({ id }) => id);

  it("puts the shortest wait first, then unknown waits", () => {
    const { open } = arrange({
      queues: [queue("no-wait-given", null), queue("long", 60), queue("short", 5)],
    });
    expect(ids(open)).toEqual(["short", "long", "no-wait-given"]);
  });

  it("keeps rides that are not open out of the queues", () => {
    const { open, down, closed, unknown } = arrange({
      queues: [
        queue("unknown", null, { status: "unknown" }),
        queue("refurbished", null, { status: "refurbishment" }),
        queue("closed", null, { status: "closed" }),
        queue("down", null, { status: "down" }),
        queue("open", 5),
      ],
    });
    expect([open, down, closed, unknown].map(ids)).toEqual([
      ["open"],
      ["down"],
      ["closed", "refurbished"],
      ["unknown"],
    ]);
  });

  it("marks favourites and uses our name for them, keeping one the feed leaves out", () => {
    const { open, unknown } = arrange({
      queues: [queue("other", 5), queue(dumboFeedId, 35)],
      favouriteIds: [crushFeedId, dumboFeedId],
    });
    expect(open).toMatchObject([
      { name: "other", isFavourite: false },
      { name: "Dumbo", isFavourite: true, waitMinutes: 35 },
    ]);
    expect(unknown).toMatchObject([
      { name: "Crush's Coaster", isFavourite: true, waitMinutes: null },
    ]);
  });

  it("puts favourites first among the rides that are not open", () => {
    const { closed } = arrange({
      queues: [
        queue("a-ride", null, { status: "closed" }),
        queue(dumboFeedId, null, { status: "closed" }),
      ],
      favouriteIds: [dumboFeedId],
    });
    expect(closed.map(({ name }) => name)).toEqual(["Dumbo", "a-ride"]);
  });

  it("filters every group by park", () => {
    const { open, unknown } = arrange({
      queues: [queue("here", 5, { parkId: "adventure-world" }), queue("there", 5)],
      favouriteIds: [crushFeedId, dumboFeedId],
      parkId: "adventure-world",
    });
    expect(ids(open)).toEqual(["here"]);
    expect(unknown.map(({ name }) => name)).toEqual(["Crush's Coaster"]);
  });
});
