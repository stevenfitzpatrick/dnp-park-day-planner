import { describe, expect, it } from "vitest";
import {
  at,
  referencePreferences as preferences,
  referenceSnapshot as reference,
  samplePreferences,
  sampleSnapshot,
} from "./fixtures/index.ts";
import {
  type Activity,
  type Commitment,
  type Condition,
  explain,
  type Performance,
  type Preferences,
  type Recommendation,
  type RecommendOptions,
  type Restaurant,
  recommend,
  type Snapshot,
  snapshotSchema,
} from "./index.ts";

const withCondition = (id: string, change: Partial<Condition>): Snapshot => ({
  ...reference,
  conditions: {
    ...reference.conditions,
    [id]: { status: "open", waitMinutes: null, ...reference.conditions[id], ...change },
  },
});
const withLunch = (change: Partial<Commitment>): Snapshot => ({
  ...reference,
  commitments: reference.commitments.map((c) => ({ ...c, ...change })),
});
const withActivity = (activity: Partial<Activity> & { id: string }, wait = 5): Snapshot => {
  const [template] = reference.activities;
  if (!template) throw new Error("fixture has no activities");
  return {
    ...reference,
    activities: [...reference.activities, { ...template, ...activity }],
    conditions: { ...reference.conditions, [activity.id]: { status: "open", waitMinutes: wait } },
  };
};
const ranked = (r: Recommendation) =>
  r.decision.kind === "activity" ? r.decision.ranked.map((e) => e.activity.id) : [];
const issues = (r: Recommendation, id: string) =>
  r.evaluations.find((e) => e.activity.id === id)?.issues.map((i) => i.code);
const timing = (r: Recommendation, id: string) =>
  r.evaluations.find((e) => e.activity.id === id)?.timing;

describe("the worked example at 11:15", () => {
  const result = recommend(reference, preferences);

  it("uses fixtures that satisfy the snapshot schema", () => {
    expect(snapshotSchema.parse(reference)).toEqual(reference);
    expect(snapshotSchema.parse(sampleSnapshot)).toEqual(sampleSnapshot);
  });

  it("recommends Small World with Dumbo as the alternative", () => {
    expect(ranked(result)).toEqual(["small-world", "dumbo"]);
  });

  it("does the arithmetic from the brief, counting the arrival buffer once", () => {
    expect(timing(result, "small-world")).toMatchObject({
      finishAt: at("11:40"),
      booking: { arriveAt: at("11:52"), minutesEarly: 23, spareMinutes: 13 },
    });
  });

  it("explains itself in the agreed words", () => {
    const { headline, body } = explain(result, reference);
    expect(headline).toBe("Try It's a Small World");
    expect(body).toBe(
      "It's a 3-minute walk and the posted wait is 10 minutes. You should finish around 11:40 and reach lunch around 11:52, 23 minutes before your booking. It's indoors if the rain starts. Dumbo is a shorter outdoor alternative if the weather holds.",
    );
  });

  it("gives the same answer inside the fuller sample day", () => {
    const demo = recommend(sampleSnapshot, samplePreferences);
    expect(explain(demo, sampleSnapshot)).toEqual(explain(result, reference));
  });
});

describe("one change at a time", () => {
  it("falls back to Dumbo when Small World closes", () => {
    const result = recommend(withCondition("small-world", { status: "closed" }), preferences);
    expect(ranked(result)).toEqual(["dumbo"]);
    expect(issues(result, "small-world")).toEqual(["closed"]);
  });

  it("offers no ride if Small World closes and outdoor rides are off", () => {
    const result = recommend(withCondition("small-world", { status: "closed" }), {
      ...preferences,
      avoidOutdoors: true,
    });
    expect(issues(result, "dumbo")).toEqual(["avoids-outdoors"]);
    expect(ranked(result)).toEqual([]);
  });

  it("heads to lunch when lunch moves to 11:45", () => {
    const result = recommend(withLunch({ startsAt: at("11:45") }), preferences);
    expect(result.decision).toMatchObject({
      kind: "head-to-booking",
      route: { walkMinutes: 10, arriveAt: at("11:25"), spareMinutes: 10 },
    });
    expect(issues(result, "small-world")).toEqual(["misses-booking"]);
    expect(issues(result, "dumbo")).toEqual(["misses-booking"]);
  });

  it("excludes Small World at a 31-minute wait", () => {
    const result = recommend(withCondition("small-world", { waitMinutes: 31 }), preferences);
    expect(issues(result, "small-world")).toContain("queue-over-limit");
    expect(ranked(result)).toEqual(["dumbo"]);
  });

  it("does not let a favourite beat the queue limit", () => {
    const result = recommend(reference, { ...preferences, favouriteIds: ["peter-pan"] });
    expect(issues(result, "peter-pan")).toContain("queue-over-limit");
    expect(ranked(result)).not.toContain("peter-pan");
  });

  it("admits it does not know when the wait feed has no data", () => {
    const snapshot = { ...reference, waitsObservedAt: null };
    const result = recommend(snapshot, preferences);
    expect(result.decision.kind).toBe("waits-unknown");
    expect(result.freshness.waits).toBe("unavailable");
    expect(result.evaluations.every((e) => e.timing === null)).toBe(true);
    expect(explain(result, snapshot).body).not.toMatch(/\d\d:\d\d/);
  });
});

describe("limits, one at a time", () => {
  // In the worked example every over-limit queue also misses lunch. Dumbo isolates the limit.
  it("applies the queue limit even when lunch is safe", () => {
    const at30 = recommend(withCondition("dumbo", { waitMinutes: 30 }), preferences);
    const at31 = recommend(withCondition("dumbo", { waitMinutes: 31 }), preferences);
    expect(issues(at30, "dumbo")).toEqual([]);
    expect(issues(at31, "dumbo")).toEqual(["queue-over-limit"]);
    expect(timing(at31, "dumbo")?.booking?.spareMinutes).toBe(2);
  });

  it("allows arriving exactly at the buffer and rejects one minute later", () => {
    const exact = recommend(withCondition("small-world", { waitMinutes: 23 }), preferences);
    const late = recommend(withCondition("small-world", { waitMinutes: 24 }), preferences);
    expect(timing(exact, "small-world")?.booking?.spareMinutes).toBe(0);
    expect(issues(exact, "small-world")).toEqual([]);
    expect(issues(late, "small-world")).toEqual(["misses-booking"]);
  });
});

describe("heights", () => {
  const coaster = { id: "coaster", name: "Sample Coaster", minHeightCm: 120 };
  const party = (heightCm: number | null) =>
    reference.party.map((m) => (m.id === "child-2" ? { ...m, heightCm } : m));

  it("rejects a ride one person is too short for, and accepts the exact minimum", () => {
    const snapshot = withActivity(coaster);
    expect(issues(recommend(snapshot, preferences), "coaster")).toEqual(["too-short"]);
    const tallEnough = { ...snapshot, party: party(120) };
    expect(issues(recommend(tallEnough, preferences), "coaster")).toEqual([]);
  });

  it("offers a confirmed alternative when a height is missing", () => {
    const result = recommend({ ...withActivity(coaster), party: party(null) }, preferences);
    expect(issues(result, "coaster")).toEqual(["height-unknown"]);
    expect(ranked(result)).toEqual(["small-world", "dumbo"]);
  });

  it("asks for the height when that is all that stands in the way", () => {
    const snapshot = { ...withActivity(coaster), party: party(null) };
    const result = recommend(snapshot, {
      ...preferences,
      excludedIds: ["small-world", "dumbo", "peter-pan"],
    });
    expect(result.decision).toMatchObject({ kind: "need-height", members: [{ id: "child-2" }] });
    expect(explain(result, snapshot).body).toContain("Child 2");
  });

  it("never asks for or checks an adult's height", () => {
    const heights = [null, 100].map((heightCm) => {
      const adults = party(120).map((m) => (m.kind === "adult" ? { ...m, heightCm } : m));
      return issues(recommend({ ...withActivity(coaster), party: adults }, preferences), "coaster");
    });
    expect(heights).toEqual([[], []]);
  });

  it("asks only for the children's heights", () => {
    const snapshot = {
      ...withActivity(coaster),
      party: reference.party.map((m) => ({ ...m, heightCm: null })),
    };
    const result = recommend(snapshot, {
      ...preferences,
      excludedIds: ["small-world", "dumbo", "peter-pan"],
    });
    expect(result.decision).toMatchObject({
      kind: "need-height",
      members: [{ id: "child-1" }, { id: "child-2" }],
    });
  });

  it("treats an unchecked height rule as unknown, not as fine", () => {
    const result = recommend(withActivity({ ...coaster, minHeightCm: "unknown" }), preferences);
    expect(issues(result, "coaster")).toEqual(["restriction-unknown"]);
  });
});

describe("missing or old information", () => {
  it("never treats a missing route as zero minutes", () => {
    const result = recommend(withActivity({ id: "far", areaId: "nowhere" }), preferences);
    expect(issues(result, "far")).toContain("route-unknown");
  });

  it("does not guess when park hours are unpublished", () => {
    const snapshot = { ...reference, parks: reference.parks.map((p) => ({ ...p, hours: null })) };
    expect(issues(recommend(snapshot, preferences), "dumbo")).toEqual(["hours-unknown"]);
  });

  it("flags waits only once they pass the freshness limit", () => {
    const age = (time: string) =>
      recommend({ ...reference, waitsObservedAt: at(time) }, preferences).freshness.waits;
    expect(age("11:10")).toBe("fresh");
    expect(age("11:09")).toBe("stale");
  });

  it("softens its promises on stale waits", () => {
    const snapshot = { ...reference, waitsObservedAt: at("10:45") };
    const { body } = explain(recommend(snapshot, preferences), snapshot);
    expect(body).toContain("when last seen, 30 minutes ago");
    expect(body).not.toContain("You should finish");
  });

  it("does not suggest a ride that cannot fit even with no queue", () => {
    const snapshot = { ...withLunch({ startsAt: at("11:40") }), waitsObservedAt: null };
    expect(recommend(snapshot, preferences).decision.kind).toBe("head-to-booking");
  });
});

describe("bookings and breaks", () => {
  it("still shows a booking the family is running late for", () => {
    const snapshot = { ...reference, now: at("12:20") };
    const result = recommend(snapshot, preferences);
    expect(result.decision.kind).toBe("head-to-booking");
    expect(explain(result, snapshot).body).toContain("15 minutes late");
  });

  it("allows a break when asked, but not past the time to leave", () => {
    const relaxed = recommend(reference, preferences, { wantsBreak: true });
    expect(relaxed.decision).toEqual({ kind: "take-a-break", until: at("11:30") });
    const tight = recommend({ ...reference, now: at("11:50") }, preferences, { wantsBreak: true });
    expect(tight.decision).toEqual({ kind: "take-a-break", until: at("11:55") });
    const none = recommend({ ...reference, now: at("11:55") }, preferences, { wantsBreak: true });
    expect(none.decision.kind).toBe("head-to-booking");
  });

  it("suggests rides freely once the booking is completed", () => {
    const result = recommend({ ...reference, completedCommitmentIds: ["lunch"] }, preferences);
    expect(result.nextBooking).toBeNull();
    expect(ranked(result)[0]).toBe("small-world");
  });

  it("will not suggest a ride that finishes after closing", () => {
    const result = recommend({ ...reference, commitments: [], now: at("21:50") }, preferences);
    expect(issues(result, "small-world")).toEqual(["outside-park-hours"]);
  });
});

describe("ranking", () => {
  it("prefers something new over something already done", () => {
    const snapshot = { ...reference, completedActivityIds: ["small-world"] };
    expect(ranked(recommend(snapshot, preferences))).toEqual(["dumbo", "small-world"]);
  });

  it("lets a favourite outrank an otherwise better option", () => {
    const result = recommend(reference, { ...preferences, favouriteIds: ["dumbo"] });
    expect(ranked(result)[0]).toBe("dumbo");
  });

  describe("the wish list", () => {
    const pointsFor = (
      picks: Partial<Preferences>,
      { wait, usual }: { wait: number; usual: number | null },
    ) => {
      const snapshot = {
        ...reference,
        activities: reference.activities.map((activity) => ({
          ...activity,
          usualWaitMinutes: usual,
        })),
        conditions: {
          ...reference.conditions,
          dumbo: { status: "open" as const, waitMinutes: wait },
        },
      };
      const { evaluations } = recommend(snapshot, { ...preferences, ...picks });
      const dumbo = evaluations.find(({ activity }) => activity.id === "dumbo");
      return dumbo?.scoreParts.find(({ factor }) => factor === "wished")?.points ?? 0;
    };
    const wishedIds = ["dumbo"];

    it("counts for more than a favourite, and replaces it", () => {
      const result = recommend(reference, {
        ...preferences,
        wishedIds,
        favouriteIds: ["dumbo"],
      });
      expect(ranked(result)[0]).toBe("dumbo");
      const factors = result.evaluations
        .find(({ activity }) => activity.id === "dumbo")
        ?.scoreParts.map(({ factor }) => factor);
      expect(factors).toContain("wished");
      expect(factors).not.toContain("favourite");
    });

    it("counts for most on its own day", () => {
      const usual = { wait: 20, usual: 20 };
      expect(pointsFor({ wishedIds }, usual)).toBe(45);
      expect(pointsFor({ wishedIds, wishedTodayIds: wishedIds }, usual)).toBe(55);
    });

    it("fades as the queue grows past its usual length, and never counts against a ride", () => {
      expect(pointsFor({ wishedIds }, { wait: 50, usual: 20 })).toBe(15);
      expect(pointsFor({ wishedIds }, { wait: 90, usual: 20 })).toBe(0);
      expect(pointsFor({ wishedIds }, { wait: 90, usual: null })).toBe(45);
    });

    it("does not beat the queue limit", () => {
      const result = recommend(reference, { ...preferences, wishedIds: ["peter-pan"] });
      expect(issues(result, "peter-pan")).toContain("queue-over-limit");
    });
  });

  it("breaks exact ties by ID, whatever order the data arrives in", () => {
    const snapshot = withActivity({ id: "a-twin", name: "Twin", areaId: "fantasyland" }, 10);
    const legs = {
      ...snapshot,
      travel: [...snapshot.travel, { from: "fantasyland", to: "a-twin", minutes: 3 }],
    };
    const reversed = { ...legs, activities: legs.activities.toReversed() };
    expect(ranked(recommend(legs, preferences)).slice(0, 2)).toEqual(["a-twin", "small-world"]);
    expect(ranked(recommend(reversed, preferences))).toEqual(ranked(recommend(legs, preferences)));
  });
});

describe("with no location, like someone browsing from home", () => {
  const browsing = (usual: Record<string, number>, change: Partial<Snapshot> = {}): Snapshot => ({
    ...reference,
    currentAreaId: null,
    travel: [],
    party: [],
    commitments: [],
    weather: { status: "unknown" },
    activities: reference.activities.map((activity) => ({
      ...activity,
      durationMinutes: null,
      exposure: "unknown",
      usualWaitMinutes: usual[activity.id] ?? null,
    })),
    ...change,
  });
  const patient = { ...preferences, maxWaitMinutes: 60 };

  it("ranks by the wait alone, without promising a walk or a finish time", () => {
    const snapshot = browsing({});
    const result = recommend(snapshot, patient);
    expect(ranked(result)).toEqual(["dumbo", "small-world", "peter-pan"]);
    expect(timing(result, "dumbo")).toBeNull();
    expect(explain(result, snapshot).body).toBe("The queue is short.");
  });

  it("finds a popular ride worth a longer wait", () => {
    const snapshot = browsing({ "peter-pan": 90, "small-world": 11 });
    const result = recommend(snapshot, patient);
    expect(ranked(result)).toEqual(["peter-pan", "small-world", "dumbo"]);
    expect(explain(result, snapshot).body).toBe("The queue is usually about 90 minutes.");
  });

  it("says when the wait is old", () => {
    const snapshot = browsing({}, { waitsObservedAt: at("11:05") });
    expect(explain(recommend(snapshot, patient), snapshot).body).toMatch(
      "The queue was last checked 10 minutes ago.",
    );
  });

  it("still applies the queue limit, park hours and unknown waits", () => {
    expect(ranked(recommend(browsing({ "peter-pan": 90 }), preferences))).not.toContain(
      "peter-pan",
    );
    const closed = recommend(browsing({}, { now: at("22:05") }), patient);
    expect(issues(closed, "dumbo")).toContain("outside-park-hours");
    const noWaits = recommend(browsing({}, { waitsObservedAt: null }), patient);
    expect(noWaits.decision.kind).toBe("waits-unknown");
  });

  it("needs the walk and the ride's length once a location is given", () => {
    const result = recommend(browsing({}, { currentAreaId: "fantasyland" }), patient);
    expect(issues(result, "dumbo")).toEqual(["route-unknown", "duration-unknown"]);
  });
});

describe("what's next in the live parks", () => {
  const anyone = { ...preferences, maxWaitMinutes: 60, tired: false };
  const live = (change: Partial<Snapshot> = {}): Snapshot => ({
    ...reference,
    now: at("15:00"),
    currentAreaId: null,
    travel: [],
    party: [],
    commitments: [],
    waitsObservedAt: at("15:00"),
    weather: { status: "known", rain: null, observedAt: at("15:00") },
    activities: reference.activities.map((activity) => ({
      ...activity,
      durationMinutes: null,
      usualWaitMinutes: 20,
    })),
    ...change,
  });
  const rain: Snapshot["weather"] = {
    status: "known",
    rain: { from: at("15:00"), until: at("16:00") },
    observedAt: at("15:00"),
  };
  const [lunch] = reference.commitments;
  if (!lunch) throw new Error("fixture has no lunch");
  const performance = (
    kind: Performance["kind"],
    time: string,
    change: Partial<Performance> = {},
  ): Performance => ({
    id: `${kind} ${time}`,
    name: `The ${kind}`,
    kind,
    parkId: "disneyland-park",
    startsAt: at(time),
    isLastToday: false,
    ...change,
  });
  const restaurant = (id: string, change: Partial<Restaurant> = {}): Restaurant => ({
    id,
    name: id,
    parkId: "disneyland-park",
    areaId: "main-street",
    service: "counter",
    closesAt: at("21:00"),
    adultPriceFrom: 15,
    ...change,
  });
  const next = (snapshot: Snapshot, options?: RecommendOptions) => {
    const { headline, body } = explain(recommend(snapshot, anyone, options), snapshot);
    return `${headline}: ${body}`;
  };

  it("prefers indoors in the rain, and says so", () => {
    expect(next(live())).toBe("Try Dumbo: The queue is usually about 20 minutes.");
    expect(next(live({ weather: rain }))).toMatch("Try It's a Small World: It's indoors, and");
  });

  it("fills the gap before a booking, then sends them there", () => {
    const booked = (time: string) => live({ commitments: [{ ...lunch, startsAt: at(time) }] });
    expect(next(booked("16:30"))).toMatch("You're free until lunch at 16:30, and");
    expect(recommend(booked("15:50"), anyone).decision.kind).toBe("head-to-booking");
    expect(next(booked("15:25"))).toMatch("Head to lunch: It starts at 15:25.");
  });

  it("stays with a chosen ride, even one that stops, until a booking is due", () => {
    const chosen = { chosenId: "small-world" };
    expect(next(live(), chosen)).toBe(
      "Head to It's a Small World: The queue is usually about 20 minutes.",
    );
    const dueParade = live({ performances: [performance("parade", "15:10")] });
    expect(recommend(dueParade, anyone, chosen).stage).toBe("next-stop");
    const stopped = live({
      conditions: { ...reference.conditions, "small-world": { status: "down", waitMinutes: null } },
    });
    expect(next(stopped, chosen)).toMatch("It isn't running right now");
    const unseen = live({ waitsObservedAt: null });
    expect(next(unseen, chosen)).toMatch("We can't see its queue right now");
    const booked = (time: string) => live({ commitments: [{ ...lunch, startsAt: at(time) }] });
    expect(next(booked("16:30"), chosen)).toMatch("You're free until lunch at 16:30.");
    expect(next(booked("15:25"), chosen)).toMatch("Head to lunch");
  });

  it("stays with a chosen restaurant or show", () => {
    const restaurants = [restaurant("Example Diner")];
    const eatAt = (time: string) =>
      next(live({ now: at(time), restaurants }), { chosenId: "Example Diner" });
    expect(eatAt("12:30")).toMatch("Lunch at Example Diner");
    expect(eatAt("16:00")).toMatch("Eat at Example Diner");
    const show = { ...lunch, id: "show", kind: "show" as const, title: "Example Show" };
    const early = live({ commitments: [{ ...show, startsAt: at("16:30") }] });
    expect(recommend(early, anyone).stage).toBe("suggestion");
    expect(next(early, { chosenId: "show" })).toMatch("Head to Example Show");
  });

  it("says to enjoy what has started, until it is over or something else is due", () => {
    const table = { ...lunch, startsAt: at("14:40"), durationMinutes: 60 };
    expect(next(live({ commitments: [table] }))).toBe(
      "Enjoy lunch: Your table was booked for 14:40.",
    );
    const { decision, stage } = recommend(live({ commitments: [table] }), anyone);
    expect(stage).toBe("under-way");
    expect(decision).toMatchObject({ startedMinutesAgo: 20 });
    const stageAt = (now: string, change: Partial<Snapshot> = {}) =>
      recommend(live({ now: at(now), commitments: [table], ...change }), anyone).stage;
    expect(stageAt("14:40")).toBe("under-way");
    expect(stageAt("15:40")).toBe("suggestion");
    expect(stageAt("15:00", { completedCommitmentIds: [table.id] })).toBe("suggestion");
    const parade = { ...lunch, id: "parade", title: "the parade", startsAt: at("15:20") };
    expect(next(live({ commitments: [table, parade] }))).toMatch("Head to the parade");
  });

  it("does not outlast the park just because a booking comes later", () => {
    const [park] = reference.parks;
    if (!park?.hours) throw new Error("fixture has no hours");
    const parks = [{ ...park, hours: { ...park.hours, closesAt: at("15:20") } }];
    const { evaluations } = recommend(
      live({ parks, commitments: [{ ...lunch, startsAt: at("19:00") }] }),
      anyone,
    );
    const peterPan = evaluations.find(({ activity }) => activity.id === "peter-pan");
    expect(peterPan?.issues.map(({ code }) => code)).toEqual(["outside-park-hours"]);
  });

  it("puts a parade or fireworks before a ride, but only just before they start", () => {
    const parade = performance("parade", "15:25");
    expect(next(live({ performances: [parade] }))).toBe(
      "See The parade: It starts at 15:25. Go early for a good view.",
    );
    expect(next(live({ performances: [performance("parade", "15:40")] }))).toMatch("Try");
    expect(next(live({ performances: [performance("parade", "15:04")] }))).toMatch("Try");
    expect(next(live({ performances: [parade], skippedActivityIds: [parade.id] }))).toMatch("Try");
    expect(next(live({ performances: [parade, performance("fireworks", "15:50")] }))).toMatch(
      "Find a spot for The fireworks",
    );
    expect(
      next(live({ performances: [parade], commitments: [{ ...lunch, startsAt: at("16:00") }] })),
    ).not.toMatch("parade");
  });

  it("offers a show when it is the last one, or when the queues are long", () => {
    const show = performance("show", "15:20");
    const busy = Object.fromEntries(
      reference.activities.map(({ id }) => [id, { status: "open" as const, waitMinutes: 55 }]),
    );
    expect(next(live({ performances: [show] }))).toMatch("Try");
    expect(next(live({ performances: [show], conditions: busy }))).toMatch("See The show");
    expect(next(live({ performances: [{ ...show, isLastToday: true }] }))).toBe(
      "See The show: It starts at 15:20, the last time today.",
    );
  });

  it("keeps what they are reading until something is due or it closes", () => {
    const showingId = "small-world";
    const show = performance("show", "15:20", { isLastToday: true });
    expect(next(live(), { showingId })).toMatch("Try It's a Small World");
    expect(next(live({ performances: [show] }), { showingId })).toMatch("Try It's a Small World");
    expect(next(live({ performances: [performance("parade", "15:20")] }), { showingId })).toMatch(
      "See The parade",
    );
    const closed = {
      ...reference.conditions,
      [showingId]: { status: "closed" as const, waitMinutes: null },
    };
    expect(next(live({ conditions: closed }), { showingId })).toMatch("Try Dumbo");
  });

  it("suggests somewhere to eat at mealtimes, near where they last were", () => {
    const hungry = (time: string, change: Partial<Snapshot> = {}) =>
      live({
        now: at(time),
        waitsObservedAt: at(time),
        restaurants: [
          restaurant("Table", { service: "table", adultPriceFrom: 5 }),
          restaurant("Far", { adultPriceFrom: 10 }),
          restaurant("Near", { areaId: "fantasyland" }),
          restaurant("Shutting", { closesAt: at("12:30"), adultPriceFrom: 1 }),
        ],
        ...change,
      });
    expect(next(hungry("12:00"))).toMatch("Lunch at Far: Quick service, so no booking needed.");
    expect(next(hungry("12:00", { lastAreaId: "fantasyland" }))).toMatch("Lunch at Near");
    expect(next(hungry("19:00"))).toMatch("Dinner at Far");
    expect(next(hungry("15:00"))).toMatch("Try");
    expect(next(hungry("12:00", { ateAt: [at("11:30")] }))).toMatch("Try");
    expect(next(hungry("12:00", { skippedActivityIds: ["lunch"] }))).toMatch("Try");
    expect(next(hungry("12:00", { commitments: [{ ...lunch, startsAt: at("14:30") }] }))).toMatch(
      "Try",
    );
  });

  it("puts food or something to do first at mealtimes, whichever they asked for", () => {
    const at12 = (change: Partial<Snapshot> = {}) =>
      live({
        now: at("12:00"),
        waitsObservedAt: at("12:00"),
        restaurants: [restaurant("Diner")],
        performances: [performance("parade", "12:20")],
        ...change,
      });
    expect(next(at12())).toMatch("See The parade");
    expect(next(at12(), { appetite: "hungry" })).toMatch("Lunch at Diner");
    const noParade = at12({ performances: [] });
    expect(next(noParade, { appetite: "not-hungry" })).toMatch("Try");
    const afternoon = { ...noParade, now: at("15:00"), waitsObservedAt: at("15:00") };
    expect(next(afternoon, { appetite: "hungry" })).toMatch("Try");
    expect(next(at12({ ateAt: [at("11:45")] }), { appetite: "hungry" })).toMatch("See The parade");
  });

  it("lists everywhere to eat and every show still possible, clear of bookings", () => {
    const options = (change: Partial<Snapshot>) => {
      const { restaurants, performances } = recommend(
        live({
          restaurants: [restaurant("Table", { service: "table" }), restaurant("Counter")],
          performances: [
            performance("show", "18:00"),
            performance("parade", "17:30"),
            performance("show", "14:00"),
            performance("show", "19:00", { parkId: null }),
          ],
          ...change,
        }),
        anyone,
      );
      return [...restaurants, ...performances].map(({ id }) => id);
    };
    expect(options({})).toEqual(["Counter", "Table", "parade 17:30", "show 18:00"]);
    expect(options({ commitments: [{ ...lunch, startsAt: at("15:30") }] })).toEqual([
      "parade 17:30",
      "show 18:00",
    ]);
    expect(options({ commitments: [{ ...lunch, startsAt: at("18:15") }] })).toEqual([
      "Counter",
      "Table",
    ]);
  });

  it("offers the shortest queue when every queue is over the limit", () => {
    const { decision } = recommend(live(), { ...anyone, maxWaitMinutes: 5 });
    expect(decision).toMatchObject({ kind: "activity", ranked: [{ waitMinutes: 10 }, {}, {}] });
  });

  it("still names a ride when the live queues are out of reach", () => {
    const snapshot = live({ waitsObservedAt: null, conditions: {} });
    expect(next(snapshot)).toMatch("Try Dumbo: We can't see the live queues right now");
  });

  it("says what to do first when the parks open again, and nothing it doesn't know", () => {
    const [park] = reference.parks;
    if (!park?.hours) throw new Error("fixture has no hours");
    const closed = (hours: typeof park.hours | null) =>
      live({
        now: at("23:00"),
        conditions: {},
        waitsObservedAt: null,
        parks: [{ ...park, hours }],
        activities: reference.activities.map((activity) => ({
          ...activity,
          durationMinutes: null,
          usualWaitMinutes: activity.id === "peter-pan" ? 55 : 20,
        })),
      });
    const tomorrow = { opensAt: "2026-06-11T07:30:00.000Z", closesAt: "2026-06-11T20:00:00.000Z" };
    expect(next(closed(tomorrow))).toBe(
      "Start with Peter Pan's Flight: Its queue is usually about 55 minutes, so go first thing tomorrow.",
    );
    expect(next(closed(park.hours))).toMatch("The parks are closed");
    const unridable = { ...closed(tomorrow), activities: [] };
    expect(next(unridable)).toBe("The parks are closed: They next open at 09:30.");
    expect(recommend(closed(null), anyone).decision.kind).not.toBe("parks-closed");
  });
});
