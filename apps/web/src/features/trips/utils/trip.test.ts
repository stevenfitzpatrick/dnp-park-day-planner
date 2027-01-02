import {
  formatParisTime,
  noOwnPicks,
  parisTimeToInstant,
  recommend,
  walkMinutes,
} from "@planner/planning-engine";
import { at, sampleSnapshot } from "@planner/planning-engine/fixtures";
import { describe, expect, it } from "vitest";
import { loadTrip, saveTrip } from "@/features/trips/utils/trip-storage.ts";
import {
  characterRestaurants,
  fireworks,
  restaurants,
  shows,
} from "@/services/themeparks/catalog/places.ts";
import {
  type Booking,
  bookingPartySize,
  newBookingDay,
  newTrip,
  nextBookingToday,
  onToday,
  parksPicked,
  sampleTrip,
  type Trip,
  type TripAction,
  toSnapshot,
  tripReducer,
} from "./trip.ts";

const decide = (trip: Trip) =>
  recommend(toSnapshot(trip), { ...trip.plan.preferences, ...noOwnPicks }).decision;
const doSmallWorld = {
  type: "complete-activity",
  id: "small-world",
  label: "It's a Small World",
  areaId: "fantasyland",
  finishAt: at("11:40"),
} as const;

describe("replanning", () => {
  it("moves on to lunch once Small World is done, keeping the booking", () => {
    const after = tripReducer(sampleTrip, doSmallWorld);
    expect(after.now).toBe(at("11:40"));
    expect(after.plan.bookings).toEqual(sampleTrip.plan.bookings);
    expect(decide(after).kind).toBe("head-to-booking");
  });

  it("does not suggest a skipped ride", () => {
    const after = tripReducer(sampleTrip, { type: "skip-activity", id: "small-world", label: "x" });
    const decision = decide(after);
    expect(decision.kind === "activity" && decision.ranked[0].activity.id).toBe("dumbo");
  });

  it("undoes the last event exactly", () => {
    expect(tripReducer(tripReducer(sampleTrip, doSmallWorld), { type: "undo" })).toEqual(
      sampleTrip,
    );
    expect(tripReducer(sampleTrip, { type: "undo" })).toEqual(sampleTrip);
  });

  it("starts the meal at the booked time when early and on arrival when late", () => {
    const [lunch] = sampleTrip.plan.bookings;
    if (!lunch) throw new Error("fixture has no lunch");
    const eat = (arriveAt: string) =>
      tripReducer(sampleTrip, { type: "complete-booking", booking: lunch, arriveAt }).now;
    expect(eat(at("12:00"))).toBe(at("13:15"));
    expect(eat(at("12:20"))).toBe(at("13:20"));
  });

  it("ignores a half-typed time", () => {
    expect(tripReducer(sampleTrip, { type: "set-time", time: "" })).toEqual(sampleTrip);
  });
});

describe("a family's own trip", () => {
  const [first, middle, last] = ["2027-02-10", "2027-02-11", "2027-02-12"];
  const visit = {
    type: "set-visit",
    dates: { first, last },
    arrivesAt: null,
    leavesAt: null,
  } as const;
  const run = (...actions: TripAction[]) => actions.reduce(tripReducer, newTrip);
  const ownTrip = onToday(run(visit, { type: "finish-setup" }), first);
  const dinner: Booking = {
    id: "dinner",
    kind: "meal",
    title: "Example Bistro",
    placeId: "example-bistro",
    areaId: "main-street",
    startsAt: parisTimeToInstant(middle, "18:00"),
    durationMinutes: 60,
    arrivalBufferMinutes: 10,
    partySize: 4,
  };

  it("cannot finish setup without dates", () => {
    expect(run({ type: "finish-setup" }).stage).toBe("setup");
    expect(ownTrip.stage).toBe("own");
  });

  it("stays on today's date however far off the trip is, and starts afresh each day", () => {
    const today = "2027-01-04";
    const waiting = onToday(run(visit, { type: "finish-setup" }), today);
    expect(waiting).toMatchObject({ day: today, now: parisTimeToInstant(today, "09:30") });
    const moved = tripReducer(waiting, { ...visit, dates: { first: middle, last } });
    expect(moved.day).toBe(today);
    const skipped = tripReducer(waiting, { type: "skip-activity", id: "dumbo", label: "Dumbo" });
    expect(onToday(skipped, today)).toBe(skipped);
    expect(onToday(skipped, "2027-01-05")).toMatchObject({ day: "2027-01-05", events: [] });
  });

  it("starts at opening, or on arrival if that is later that day", () => {
    expect(ownTrip.now).toBe(parisTimeToInstant(first, "09:30"));
    const arrivesAt = parisTimeToInstant(first, "14:00");
    const late = tripReducer(ownTrip, { ...visit, arrivesAt });
    expect(late.now).toBe(arrivesAt);
    expect(onToday(late, middle).now).toBe(parisTimeToInstant(middle, "09:30"));
  });

  it("takes the number of people at a table from the trip, even for an older booking", () => {
    const grown = tripReducer(ownTrip, { type: "set-party-size", kind: "child", count: 3 });
    expect(bookingPartySize(grown.plan, dinner)).toBe(5);
    expect(bookingPartySize(grown.plan, { ...dinner, kind: "character-meal" })).toBe(4);
  });

  it("starts a new booking on a day of the trip", () => {
    expect(newBookingDay(run(visit))).toBe(first);
    expect(newBookingDay(onToday(ownTrip, "2027-01-04"))).toBe(first);
    expect(newBookingDay(onToday(ownTrip, middle))).toBe(middle);
    expect(newBookingDay(onToday(ownTrip, last))).toBe(last);
  });

  it("plans only around today's bookings", () => {
    const booked = tripReducer(ownTrip, { type: "save-booking", booking: dinner });
    expect(toSnapshot(booked).commitments).toEqual([]);
    const next = onToday(booked, middle);
    expect(toSnapshot(next).commitments.map((c) => c.id)).toEqual(["dinner"]);
  });

  it("shows a booking on its own day by the real clock", () => {
    const booked = tripReducer(ownTrip, { type: "save-booking", booking: dinner });
    const at = (day: string, time: string) =>
      nextBookingToday(booked, parisTimeToInstant(day, time));
    expect(at(first, "17:00")).toBeNull();
    expect(at(middle, "10:00")?.commitment.id).toBe("dinner");
    expect(formatParisTime(at(middle, "10:00")?.leaveBy ?? "")).toBe("17:47");
    expect(at(middle, "20:00")).toBeNull();
    expect(nextBookingToday({ ...booked, stage: "setup" }, booked.now)).toBeNull();
  });

  it("changes a booking in place and keeps ones outside new dates", () => {
    const moved = { ...dinner, startsAt: parisTimeToInstant(last, "19:00") };
    const trip = run(
      visit,
      { type: "save-booking", booking: dinner },
      { type: "save-booking", booking: moved },
      { ...visit, dates: { first, last: middle } },
    );
    expect(trip.plan.bookings).toEqual([moved]);
  });

  it("keeps the day's progress when only the last day changes", () => {
    const skipped = tripReducer(ownTrip, { type: "skip-activity", id: "dumbo", label: "Dumbo" });
    const longer = tripReducer(skipped, { ...visit, dates: { first, last: "2027-02-13" } });
    expect(longer.events).toHaveLength(1);
  });

  it("keeps what is known about people when the party grows or shrinks", () => {
    const trip = run(
      { type: "set-party-size", kind: "child", count: 2 },
      { type: "set-height", memberId: "child-1", heightCm: 110 },
      { type: "set-age", memberId: "child-1", ageYears: 5 },
      { type: "set-party-size", kind: "adult", count: 1 },
      { type: "set-party-size", kind: "child", count: 1 },
    );
    expect(trip.plan.party).toMatchObject([
      { id: "adult-1", heightCm: null },
      { id: "child-1", heightCm: 110, ageYears: 5 },
    ]);
  });

  it("never gives a new person the id of someone already there", () => {
    const child = (id: string) => ({
      id,
      kind: "child" as const,
      label: id,
      heightCm: null,
      ageYears: null,
    });
    const withGap = {
      ...ownTrip,
      plan: { ...ownTrip.plan, party: [child("child-1"), child("child-3")] },
    };
    const grown = tripReducer(withGap, { type: "set-party-size", kind: "child", count: 3 });
    expect(grown.plan.party.map(({ id }) => id)).toEqual(["child-1", "child-2", "child-3"]);
  });

  it("limits the planner to the park chosen for that day", () => {
    const parks = (trip: Trip) => toSnapshot(trip).ticketedParkIds;
    const onePark = tripReducer(ownTrip, { type: "set-stay", change: { ticket: "one-park" } });
    expect(parks(onePark)).toEqual(["disneyland-park", "adventure-world"]);
    const chosen = tripReducer(onePark, {
      type: "set-park",
      day: first,
      parkId: "adventure-world",
    });
    expect(parks(chosen)).toEqual(["adventure-world"]);
    expect(chosen.currentAreaId).toBe("worlds-of-pixar");
    expect(parks(onToday(chosen, middle))).toHaveLength(2);
    const ahead = tripReducer(chosen, { type: "set-park", day: middle, parkId: "disneyland-park" });
    expect(ahead).toMatchObject({ day: first, currentAreaId: "worlds-of-pixar" });
    expect(parks(onToday(ahead, middle))).toEqual(["disneyland-park"]);
  });

  it("saves the parks picked for a day trip and keeps them when its date moves", () => {
    const visit = (day: string): TripAction => ({
      type: "set-visit",
      dates: { first: day, last: day },
      arrivesAt: null,
      leavesAt: null,
    });
    const pick = (trip: Trip, ...parkIds: string[]) =>
      tripReducer(trip, { type: "set-parks", parkIds });
    const dayTrip = tripReducer(newTrip, visit(first));
    expect(parksPicked(dayTrip.plan)).toEqual([]);

    const one = pick(dayTrip, "adventure-world");
    expect(one.plan).toMatchObject({
      stay: { ticket: "one-park" },
      parkByDay: { [first]: "adventure-world" },
    });
    const moved = tripReducer(one, visit(middle));
    expect(moved.plan.parkByDay).toEqual({ [middle]: "adventure-world" });
    expect(parksPicked(moved.plan)).toEqual(["adventure-world"]);

    const both = pick(moved, "adventure-world", "disneyland-park");
    expect(both.plan).toMatchObject({ stay: { ticket: "both-parks" }, parkByDay: {} });
    expect(parksPicked(both.plan)).toHaveLength(2);
    expect(pick(both).plan).toMatchObject({ stay: { ticket: null }, parkByDay: {} });
  });

  it("keeps a single park picked for a longer trip on every day, however the dates move", () => {
    const visit = (from: string, to: string): TripAction => ({
      type: "set-visit",
      dates: { first: from, last: to },
      arrivesAt: null,
      leavesAt: null,
    });
    const actions: TripAction[] = [
      visit(first, middle),
      { type: "set-parks", parkIds: ["adventure-world"] },
    ];
    const picked = actions.reduce(tripReducer, newTrip);
    expect(picked.plan.parkByDay).toEqual({
      [first]: "adventure-world",
      [middle]: "adventure-world",
    });
    const moved = tripReducer(picked, visit(middle, last));
    expect(moved.plan.parkByDay).toEqual({
      [middle]: "adventure-world",
      [last]: "adventure-world",
    });
  });

  it("hides early access only when the family has said they don't have it", () => {
    const early = (extraMagicTime: boolean | null) =>
      toSnapshot(tripReducer(ownTrip, { type: "set-stay", change: { extraMagicTime } })).parks[0]
        ?.earlyAccessFrom;
    expect(early(false)).toBeNull();
    expect(early(true)).toBe(parisTimeToInstant(first, "08:30"));
    expect(early(null)).toBe(parisTimeToInstant(first, "08:30"));
  });

  it("resets the demo day without touching the plan", () => {
    const actions: TripAction[] = [
      { type: "save-booking", booking: dinner },
      { type: "set-time", time: "15:00" },
      { type: "reset" },
    ];
    const trip = actions.reduce(tripReducer, ownTrip);
    expect(trip.now).toBe(ownTrip.now);
    expect(trip.plan.bookings).toEqual([dinner]);
  });
});

describe("places", () => {
  it("puts every place in a known area", () => {
    const areaIds = sampleSnapshot.areas.map((area) => area.id);
    const places = [...restaurants, ...characterRestaurants, ...shows, ...fireworks];
    expect(places.filter((place) => !areaIds.includes(place.areaId))).toEqual([]);
  });

  it("has a walk between every two areas", () => {
    const { areas, travel } = sampleSnapshot;
    const places = areas.map(({ id }) => ({ id, areaId: id }));
    const missing = places.flatMap((from) =>
      places.filter((to) => walkMinutes(travel, from, to) === null).map((to) => [from.id, to.id]),
    );
    expect(missing).toEqual([]);
  });
});

describe("storage", () => {
  it("restores what was saved", () => {
    const changed = tripReducer(sampleTrip, { type: "set-area", areaId: "frontierland" });
    saveTrip(changed);
    expect(loadTrip()).toEqual(changed);
  });

  it("opens a trip saved with adult heights, dropping only those", () => {
    const { plan } = sampleTrip;
    saveTrip({
      ...sampleTrip,
      plan: {
        ...plan,
        party: plan.party.map((m) => (m.kind === "adult" ? { ...m, heightCm: 170 } : m)),
      },
    });
    expect(loadTrip()).toEqual(sampleTrip);
  });

  it("no longer opens the made-up trip", () => {
    const stored = JSON.stringify({ ...sampleTrip, stage: "sample" });
    localStorage.setItem("park-day-planner:trip", stored);
    expect(loadTrip()).toEqual(newTrip);
  });

  it.each(["not json", "{}", '{"version":99}'])("has no trip for %s", (stored) => {
    localStorage.setItem("park-day-planner:trip", stored);
    expect(loadTrip()).toEqual(newTrip);
  });
});
