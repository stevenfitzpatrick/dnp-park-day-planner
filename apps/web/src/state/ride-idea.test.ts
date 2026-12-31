import { describe, expect, it } from "vitest";
import { rideNames } from "../data/ride-facts.ts";
import type { ParkHours } from "./park-hours.ts";
import type { Queue, QueuesNow } from "./queues.ts";
import { rideIdea } from "./ride-idea.ts";

const NOW = "2030-01-05T12:00:00.000Z";
const PETER_PAN = "7c5b2c2d-1082-4e5c-b155-dc492db16e6e";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const TEA_CUPS = "bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de";
const CRUSH = "f0d4b531-e291-471b-9527-00410c2bbd65";
const RAILROAD = "a5afa85c-ee58-4f47-8626-fa4057e7d266";

const open = (id: string, waitMinutes: number | null, parkId = "disneyland-park"): Queue => ({
  id,
  name: rideNames.get(id) ?? id,
  parkId,
  status: "open",
  waitMinutes,
  premierAccess: null,
  singleRider: null,
  statusSince: null,
});
const known = (...rides: Queue[]): QueuesNow => ({
  status: "known",
  rides,
  checkedAt: Date.parse(NOW),
});
const park = (id: string, name: string, opens: string, closes: string) => ({
  park: { id, name },
  days: [{ opensAt: `2030-01-05T${opens}:00.000Z`, closesAt: `2030-01-05T${closes}:00.000Z` }],
  earlyEntry: [],
});
const hours: ParkHours = {
  status: "known",
  measuredAt: Date.parse(NOW),
  parks: [
    park("disneyland-park", "Disneyland Park", "08:30", "21:00"),
    park("adventure-world", "Disney Adventure World", "13:00", "20:00"),
  ],
};
const idea = (queues: QueuesNow, passedOver: string[] = []) =>
  rideIdea(queues, hours, NOW, passedOver);

describe("a ride idea without a trip", () => {
  it("prefers a popular ride with a short queue to a small ride with a shorter one", () => {
    expect(idea(known(open(TEA_CUPS, 5), open(PETER_PAN, 20)))).toMatchObject({
      headline: "Try Peter Pan's Flight",
      body: "The posted wait is 20 minutes, compared with about 55 minutes usually. Next best is Mad Hatter's Tea Cups, at 5 minutes.",
      parkName: "Disneyland Park",
      ride: { id: PETER_PAN },
    });
  });

  it("leaves out closed parks, broken rides, unknown waits and the railway", () => {
    const queues = known(
      open(CRUSH, 5, "adventure-world"),
      { ...open(PETER_PAN, null), status: "down" },
      { ...open(TEA_CUPS, null), status: "refurbishment" },
      open(RAILROAD, 0),
      open(DUMBO, 25),
    );
    expect(idea(queues)).toMatchObject({ ride: { id: DUMBO }, passOverNext: null });
  });

  it("says there is no queue rather than a wait of 0", () => {
    expect(idea(known(open(DUMBO, 0)))?.body).toBe(
      "There is no queue, compared with about 28 minutes usually.",
    );
  });

  it("moves through every ride, then starts again", () => {
    const queues = known(open(PETER_PAN, 20), open(DUMBO, 20));
    const first = idea(queues);
    const second = idea(queues, first?.passOverNext ?? []);
    const third = idea(queues, second?.passOverNext ?? []);
    expect([first, second, third].map((shown) => shown?.ride.id)).toEqual([
      PETER_PAN,
      DUMBO,
      PETER_PAN,
    ]);
  });

  it("starts again when the only rides left have closed", () => {
    expect(idea(known(open(PETER_PAN, 20)), [PETER_PAN])).toMatchObject({
      ride: { id: PETER_PAN },
      passOverNext: null,
    });
  });

  it("offers nothing without live queues, park hours or a queue under an hour", () => {
    const queues = known(open(DUMBO, 10));
    expect(idea({ status: "unknown" })).toBeNull();
    expect(rideIdea(queues, { status: "unknown" }, NOW, [])).toBeNull();
    expect(idea(known(open(DUMBO, null)))).toBeNull();
    expect(idea(known(open(PETER_PAN, 65)))).toBeNull();
  });
});
