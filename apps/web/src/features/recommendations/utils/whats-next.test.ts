import { parisTimeToInstant } from "@planner/planning-engine";
import { describe, expect, it } from "vitest";
import { usualQueueMinutes } from "@/features/rides/data/usual-queues.ts";
import { sampleTrip, type Trip } from "@/features/trips/utils/trip.ts";
import type { Weather } from "@/features/weather/state/weather.ts";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import type { ParkHours } from "@/services/themeparks/park-hours.ts";
import type { Performance } from "@/services/themeparks/performances.ts";
import type { Queue, QueuesNow } from "@/services/themeparks/queues.ts";
import type { LandOnDay } from "@/services/themeparks/restaurants.ts";
import { type WhatsNextInput, whatsNext } from "./whats-next.ts";

const DAY = "2030-01-05";
const at = (time: string, day = DAY) => parisTimeToInstant(day, time);
const NOW = at("15:00");
const PETER_PAN = "7c5b2c2d-1082-4e5c-b155-dc492db16e6e";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const TEA_CUPS = "bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de";
const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
const CRUSH = "f0d4b531-e291-471b-9527-00410c2bbd65";
const RAILROAD = "a5afa85c-ee58-4f47-8626-fa4057e7d266";

const ride = (id: string, waitMinutes: number | null, change: Partial<Queue> = {}): Queue => ({
  id,
  name: id,
  parkId: "disneyland-park",
  status: "open",
  waitMinutes,
  premierAccess: null,
  singleRider: null,
  statusSince: null,
  ...change,
});
const known = (...rides: Queue[]): QueuesNow => ({
  status: "known",
  rides,
  checkedAt: Date.parse(NOW),
});
const park = (id: string, name: string, closes = "21:00") => ({
  park: { id, name },
  days: [DAY, "2030-01-06"].map((day) => ({
    opensAt: at("09:30", day),
    closesAt: at(closes, day),
  })),
  earlyEntry: [],
});
const hours: ParkHours = {
  status: "known",
  measuredAt: Date.parse(NOW),
  parks: [
    park("disneyland-park", "Disneyland Park"),
    park("adventure-world", "Adventure World", "14:00"),
  ],
};
const sky = (now: "rain" | "clear"): Weather => ({
  status: "known",
  sky: now,
  isDay: true,
  windy: false,
  temperatureC: 9,
  measuredAt: Date.parse(NOW),
});
const parade = (time: string): Performance => ({
  code: "P1GS57",
  kind: "parade",
  name: "Example Parade presented by Example",
  park: "Disneyland Park",
  startsAt: at(time),
  durationMinutes: 20,
});
const quiet = known(ride(PETER_PAN, 20), ride(DUMBO, 20), ride(TEA_CUPS, 5));
const trip: Trip = {
  ...sampleTrip,
  plan: { ...sampleTrip.plan, bookings: [] },
};
const ask = (change: Partial<WhatsNextInput> = {}) =>
  whatsNext({
    now: NOW,
    hours,
    queues: quiet,
    performances: [],
    weather: sky("clear"),
    lands: [],
    adultPriceOf: () => null,
    trip: null,
    favouriteIds: [],
    wishes: [],
    day: { doneRideIds: [], plannedIds: [], ateAt: [], plans: [], lastRideId: null, chosen: null },
    passedOver: [],
    showingId: null,
    appetite: null,
    ...change,
  });
const headline = (change?: Partial<WhatsNextInput>) => ask(change)?.headline;

it("knows where every ride it can suggest is", () => {
  const missing = [...usualQueueMinutes.keys()].filter((id) => !ridePlaces.has(id));
  expect(missing.map((id) => rideNames.get(id) ?? id)).toEqual([]);
});

describe("what's next from the live feeds", () => {
  it("moves on from a ride once it is done, and repeats one only when nothing else is left", () => {
    const done = (...doneRideIds: string[]) => ({
      day: { doneRideIds, plannedIds: [], ateAt: [], plans: [], lastRideId: null, chosen: null },
      showingId: PETER_PAN,
      queues: known(ride(PETER_PAN, 5), ride(BIG_THUNDER, 60)),
    });
    expect(headline(done())).toMatch("Peter Pan");
    expect(headline(done(PETER_PAN))).toMatch("Big Thunder");
    expect(headline(done(BIG_THUNDER, PETER_PAN))).toMatch(/^Try /);
  });

  it("prefers a popular ride with a short queue to a small ride with a shorter one", () => {
    expect(ask()).toMatchObject({
      headline: "Try Peter Pan's Flight",
      body: "The queue is usually about 55 minutes.",
    });
  });

  it("puts the wish list first, until its queue is much longer than usual", () => {
    const wishes = [{ rideId: DUMBO, isForToday: false }];
    expect(ask({ wishes })).toMatchObject({
      headline: "Try Dumbo the Flying Elephant",
      body: expect.stringContaining("It's on your wish list"),
    });
    const queues = known(ride(PETER_PAN, 20), ride(DUMBO, 60));
    expect(headline({ wishes, queues })).toBe("Try Peter Pan's Flight");
  });

  it("leaves out closed parks, broken rides and the railway", () => {
    const queues = known(
      ride(CRUSH, 5, { parkId: "adventure-world" }),
      ride(PETER_PAN, null, { status: "down" }),
      ride(TEA_CUPS, null, { status: "refurbishment" }),
      ride(RAILROAD, 0),
      ride(DUMBO, 25),
    );
    expect(headline({ queues })).toBe("Try Dumbo the Flying Elephant");
  });

  it("uses the family's heights, never list, favourites and what they have done", () => {
    const queues = known(ride(BIG_THUNDER, 5), ride(PETER_PAN, 10), ride(DUMBO, 20));
    const small: Trip = {
      ...trip,
      plan: {
        ...trip.plan,
        party: [{ id: "c", kind: "child", label: "Child 1", heightCm: 95, ageYears: null }],
      },
    };
    expect(headline({ queues })).toBe("Try Big Thunder Mountain");
    expect(headline({ queues, trip: small })).toBe("Try Peter Pan's Flight");
    expect(headline({ queues, trip: small, favouriteIds: [DUMBO] })).toBe(
      "Try Dumbo the Flying Elephant",
    );
    const never = { ...small.plan.preferences, excludedIds: ["peter-pan"] };
    expect(
      headline({ queues, trip: { ...small, plan: { ...small.plan, preferences: never } } }),
    ).toBe("Try Dumbo the Flying Elephant");
    const day = {
      doneRideIds: [PETER_PAN],
      plannedIds: [],
      ateAt: [],
      plans: [],
      lastRideId: PETER_PAN,
      chosen: null,
    };
    expect(headline({ queues, trip: small, day })).toBe("Try Dumbo the Flying Elephant");
  });

  it("moves on once a suggestion is accepted, and never brings it back while it is planned", () => {
    const day = {
      doneRideIds: [],
      plannedIds: [PETER_PAN],
      ateAt: [],
      plans: [],
      lastRideId: null,
      chosen: null,
    };
    const queues = known(ride(PETER_PAN, 5), ride(BIG_THUNDER, 20));
    expect(pressing(4, { day, queues }).join()).not.toMatch("Peter Pan");
    expect(headline({ day, queues, showingId: PETER_PAN })).toMatch("Big Thunder");
  });

  it("stays on what they said yes to, whatever else comes up, until they want other ideas", () => {
    const chosen = { entryId: "entry", id: PETER_PAN };
    const day = {
      doneRideIds: [],
      plannedIds: [PETER_PAN],
      ateAt: [],
      plans: [],
      lastRideId: null,
      chosen,
    };
    const performances = [parade("15:10")];
    const next = ask({ day, performances });
    expect(next).toMatchObject({
      headline: "Head to Peter Pan's Flight",
      dayItemId: "entry",
      result: { stage: "next-stop" },
    });
    const passedOver = next?.passOverNext ?? [];
    const others = ask({ day: { ...day, chosen: null }, performances, passedOver });
    expect(others).toMatchObject({ headline: "See Example Parade", dayItemId: null });
  });

  it("keeps a done ride out of the round, and out of what was passed over", () => {
    const day = {
      doneRideIds: [PETER_PAN],
      plannedIds: [],
      ateAt: [],
      plans: [],
      lastRideId: PETER_PAN,
      chosen: null,
    };
    const queues = known(ride(PETER_PAN, 5), ride(BIG_THUNDER, 20), ride(DUMBO, 20));
    const seen = pressing(6, { day, queues });
    expect(new Set(seen).size).toBe(2);
    expect(seen.some((name, i) => name === seen[i - 1])).toBe(false);
    expect(seen.join()).not.toMatch("Peter Pan");
    expect(ask({ day, queues })?.passOverNext).not.toContain(PETER_PAN);
  });

  const pressing = (times: number, change: Partial<WhatsNextInput> = {}) => {
    const seen: string[] = [];
    let passedOver: string[] = [];
    let showingId: string | null = null;
    for (let i = 0; i < times; i++) {
      const next = ask({ ...change, passedOver, showingId });
      seen.push(next?.headline ?? "nothing");
      passedOver = next?.passOverNext ?? [];
      showingId = next?.id ?? null;
    }
    return seen;
  };

  it("moves through everything on offer, then starts again without repeating the last", () => {
    const seen = pressing(5);
    expect(new Set(seen.slice(0, 3)).size).toBe(3);
    expect(seen[3]).toBe(seen[0]);
    expect(seen[4]).toBe(seen[1]);
  });

  it("starts again rather than offering an endless queue or asking for a height", () => {
    const queues = known(ride(PETER_PAN, 20), ride(DUMBO, 20), ride(BIG_THUNDER, 90));
    expect(pressing(4, { queues })).not.toContain("Try Big Thunder Mountain");
    const child = {
      id: "c",
      kind: "child" as const,
      label: "Child 1",
      heightCm: null,
      ageYears: 5,
    };
    const unmeasured = { ...trip, plan: { ...trip.plan, party: [child] } };
    const mixed = known(ride(PETER_PAN, 20), ride(BIG_THUNDER, 20));
    expect(new Set(pressing(3, { queues: mixed, trip: unmeasured }))).toEqual(
      new Set(["Try Peter Pan's Flight"]),
    );
  });

  it("lets a booking be passed over, and keeps a passed meal away", () => {
    const [booking] = sampleTrip.plan.bookings;
    if (!booking) throw new Error("fixture has no booking");
    const plans = [{ ...booking, title: "lunch", startsAt: at("15:10") }];
    const day = {
      doneRideIds: [],
      plannedIds: [],
      ateAt: [],
      plans,
      lastRideId: null,
      chosen: null,
    };
    expect(pressing(4, { day })).toEqual([
      "Head to lunch",
      "Try Peter Pan's Flight",
      expect.stringMatching("Try"),
      expect.stringMatching("Try"),
    ]);
  });

  it("names a first ride only in the park the ticket covers that day", () => {
    const onePark: Trip = {
      ...trip,
      plan: {
        ...trip.plan,
        stay: { ...trip.plan.stay, ticket: "one-park" },
        parkByDay: { [DAY]: "adventure-world", "2030-01-06": "disneyland-park" },
      },
    };
    const queues = known(
      ride(CRUSH, null, { parkId: "adventure-world", status: "closed" }),
      ride(PETER_PAN, 20),
    );
    expect(headline({ queues, trip: onePark })).toBe("Start with Peter Pan's Flight");
  });

  it("points out a parade that is about to start, without its sponsor", () => {
    expect(ask({ performances: [parade("15:20")] })).toMatchObject({
      headline: "See Example Parade",
      id: `P1GS57 ${at("15:20")}`,
    });
    expect(headline({ performances: [parade("16:20")] })).toMatch("Try");
  });

  it("offers only somewhere open to eat, and gives its menu price", () => {
    const land = (kind: "open" | "not-open-now"): LandOnDay => ({
      name: "Discoveryland",
      hasHours: true,
      types: [
        {
          type: "snacks",
          restaurants: [
            { id: "s", name: "Snacks", state: { kind: "open", closesAt: at("21:00") } },
          ],
          withoutHours: [],
        },
        {
          type: "quick",
          restaurants: [{ id: "q", name: "Counter", state: { kind, closesAt: at("21:00") } }],
          withoutHours: [],
        },
      ],
    });
    const lunch = { now: at("12:30"), adultPriceOf: () => 15 };
    expect(ask({ ...lunch, lands: [land("open")] })).toMatchObject({
      headline: "Lunch at Counter",
      id: "q",
      result: { decision: { restaurant: { adultPriceFrom: 15, areaId: "discoveryland" } } },
    });
    expect(headline({ ...lunch, lands: [land("not-open-now")] })).toMatch("Try");
  });

  describe("at a mealtime", () => {
    const places = ["a", "b"].map((id) => ({
      id,
      name: id.toUpperCase(),
      state: { kind: "open" as const, closesAt: at("21:00") },
    }));
    const lands: LandOnDay[] = [
      {
        name: "Discoveryland",
        hasHours: true,
        types: [{ type: "quick", restaurants: places, withoutHours: [] }],
      },
    ];
    const noon = { now: at("12:30"), lands };
    const ride = {
      kind: "activity",
      ranked: expect.arrayContaining([
        expect.objectContaining({ activity: expect.objectContaining({ id: PETER_PAN }) }),
      ]),
    };
    const meal = (id: string) => ({ kind: "meal", restaurant: { id } });

    it("offers a ride beside food, and food beside a ride once they aren't hungry", () => {
      expect(ask(noon)).toMatchObject({ headline: "Lunch at A", instead: ride });
      expect(ask({ ...noon, appetite: "not-hungry" })).toMatchObject({
        result: { decision: ride },
        instead: meal("a"),
      });
    });

    it("offers a show that is about to start as the other choice", () => {
      expect(ask({ ...noon, appetite: "hungry", performances: [parade("12:45")] })).toMatchObject({
        headline: "Lunch at A",
        instead: { kind: "performance" },
      });
    });

    it("moves to another restaurant on a skip, and to rides once each has been seen", () => {
      expect(pressing(3, noon)).toEqual(["Lunch at A", "Lunch at B", "Try Peter Pan's Flight"]);
    });

    it("still offers a way out of food when every ride has been done", () => {
      const day = {
        doneRideIds: [PETER_PAN, DUMBO, TEA_CUPS],
        plannedIds: [],
        ateAt: [],
        plans: [],
        lastRideId: null,
        chosen: null,
      };
      expect(ask({ ...noon, day })?.instead).toMatchObject({ kind: "activity" });
    });

    it("offers one thing outside mealtimes, and after they have eaten", () => {
      expect(ask({ lands })?.instead).toBeNull();
      const day = {
        doneRideIds: [],
        plannedIds: [],
        ateAt: [at("12:00")],
        plans: [],
        lastRideId: null,
        chosen: null,
      };
      expect(ask({ ...noon, day })).toMatchObject({ result: { decision: ride }, instead: null });
    });
  });

  it("names tomorrow's first ride, but not one shut for months", () => {
    const night = at("23:00");
    const queues = known(
      ride(CRUSH, null, { parkId: "adventure-world", status: "closed", statusSince: 0 }),
      ride(PETER_PAN, null, { status: "closed", statusSince: Date.parse(at("21:00")) }),
    );
    expect(ask({ now: night, queues })).toMatchObject({
      headline: "Start with Peter Pan's Flight",
      body: "Its queue is usually about 55 minutes, so go first thing tomorrow.",
    });
  });

  it("still answers without live queues, but not without park hours", () => {
    expect(ask({ queues: { status: "unknown" } })?.body).toMatch("We can't see the live queues");
    expect(ask({ hours: { status: "unknown" }, queues: { status: "unknown" } })).toBeNull();
  });
});
