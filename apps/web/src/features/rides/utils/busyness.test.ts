import { describe, expect, it } from "vitest";
import { rideFacts, rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import { notRideIds, parkByFeedId } from "@/services/themeparks/catalog/ride-feed.ts";
import type { Queue, QueuesNow } from "@/services/themeparks/queues.ts";
import { usualQueueMinutes } from "../data/usual-queues.ts";
import { parkBusyness, shortestBigRide } from "./busyness.ts";

const PARK = "disneyland-park";
const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
const PETER_PAN = "7c5b2c2d-1082-4e5c-b155-dc492db16e6e";
const INDIANA_JONES = "5d0ce227-7ad0-4402-a95b-6cf56f25a8ec";
const BUZZ = "03992704-698d-474b-a721-a5ac3498edb9";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const TEA_CUPS = "bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de";
const SIX = [BIG_THUNDER, PETER_PAN, INDIANA_JONES, BUZZ, DUMBO, TEA_CUPS];

const usual = (id: string) => usualQueueMinutes.get(id) ?? 0;
const open = (id: string, waitMinutes: number | null, parkId = PARK): Queue => ({
  id,
  name: rideNames.get(id) ?? id,
  parkId,
  status: "open",
  waitMinutes,
  premierAccess: null,
  singleRider: null,
  statusSince: null,
});
const shut = (id: string, status: Queue["status"] = "closed"): Queue => ({
  ...open(id, null),
  status,
});
const known = (...rides: Queue[]): QueuesNow => ({ status: "known", rides, checkedAt: 0 });
const ridesAt = (share: number) => SIX.map((id) => open(id, usual(id) * share));
const at = (share: number) => known(...ridesAt(share));

describe("how busy a park is", () => {
  it.each([
    [0, "quiet", 0],
    [0.8, "quiet", 80],
    [0.85, "usual", 85],
    [1, "usual", 100],
    [1.15, "usual", 115],
    [1.2, "busy", 120],
    [1.45, "busy", 145],
    [1.5, "very-busy", 150],
    [2.5, "very-busy", 250],
  ])("calls queues at %s of usual %s", (share, level, percentOfUsual) => {
    expect(parkBusyness(at(share), PARK)).toEqual({ status: "known", level, percentOfUsual });
  });

  it("is not made quieter by a popular ride closing", () => {
    const withoutBigThunder = known(
      shut(BIG_THUNDER, "down"),
      ...SIX.slice(1).map((id) => open(id, usual(id) * 1.5)),
    );
    expect(parkBusyness(withoutBigThunder, PARK)).toMatchObject({ percentOfUsual: 150 });
  });

  it("ignores the other park, unknown waits and rides with no usual queue", () => {
    const noisy = known(
      ...ridesAt(1),
      open("f0d4b531-e291-471b-9527-00410c2bbd65", 300, "adventure-world"),
      open("14f756d6-d6fa-4200-8b41-db84ba294fa6", null),
      open("a-brand-new-ride", 300),
    );
    expect(parkBusyness(noisy, PARK)).toMatchObject({ percentOfUsual: 100 });
  });

  it("does not judge from a handful of queues", () => {
    const four = known(...SIX.slice(0, 4).map((id) => open(id, 60)));
    expect(parkBusyness(four, PARK)).toEqual({ status: "too-few-queues" });
  });

  it("says when no rides are open, and never calls that quiet", () => {
    const night = known(...SIX.map((id) => shut(id)));
    expect(parkBusyness(night, PARK)).toEqual({ status: "rides-closed" });
  });

  it.each([
    ["the park is missing", known()],
    ["every status is unknown", known(...SIX.map((id) => shut(id, "unknown")))],
    ["the feed is unavailable", { status: "unknown" } as const],
  ])("is unknown when %s", (_, queues) => {
    expect(parkBusyness(queues, PARK)).toEqual({ status: "unknown" });
  });
});

describe("the shortest big ride", () => {
  it("skips small rides with shorter queues", () => {
    const queues = known(
      open(TEA_CUPS, 5),
      open(BIG_THUNDER, 60),
      open(INDIANA_JONES, 20),
      open(PETER_PAN, 45),
    );
    expect(shortestBigRide(queues, PARK)).toEqual({
      id: INDIANA_JONES,
      name: "Indiana Jones and the Temple of Peril",
      waitMinutes: 20,
    });
  });

  it("counts a gentle ride that usually has a long queue", () => {
    const queues = known(open(PETER_PAN, 30), open(BIG_THUNDER, 60));
    expect(shortestBigRide(queues, PARK)).toMatchObject({ id: PETER_PAN });
  });

  it("prefers the usually busier ride when two queues are equal", () => {
    const queues = known(open(INDIANA_JONES, 20), open(BIG_THUNDER, 20));
    expect(shortestBigRide(queues, PARK)).toMatchObject({ id: BIG_THUNDER });
  });

  it("is missing when no big ride has a known wait", () => {
    expect(shortestBigRide(known(shut(BIG_THUNDER), open(TEA_CUPS, 5)), PARK)).toBeNull();
    expect(shortestBigRide(known(open(BIG_THUNDER, null)), PARK)).toBeNull();
    expect(shortestBigRide({ status: "checking" }, PARK)).toBeNull();
  });
});

it("only has usual queues for rides we know", () => {
  expect(
    [...usualQueueMinutes.keys()].filter((id) => !rideFacts.has(id) || notRideIds.has(id)),
  ).toEqual([]);
  expect([...parkByFeedId.values()].map(({ id }) => id)).toContain(PARK);
});
