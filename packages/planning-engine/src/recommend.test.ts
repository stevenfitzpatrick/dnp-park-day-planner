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
  type Recommendation,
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
    expect(explain(result, snapshot).body).toBe(
      "The posted wait is 10 minutes. Next best is It's a Small World, at 10 minutes.",
    );
  });

  it("finds a popular ride worth a longer wait", () => {
    const snapshot = browsing({ "peter-pan": 90, "small-world": 11 });
    const result = recommend(snapshot, patient);
    expect(ranked(result)).toEqual(["peter-pan", "small-world", "dumbo"]);
    expect(explain(result, snapshot).body).toMatch(
      "The posted wait is 40 minutes, compared with about 90 minutes usually.",
    );
  });

  it("says when the wait is old", () => {
    const snapshot = browsing({}, { waitsObservedAt: at("11:05") });
    expect(explain(recommend(snapshot, patient), snapshot).body).toMatch(
      "The wait was 10 minutes when last seen, 10 minutes ago.",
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
