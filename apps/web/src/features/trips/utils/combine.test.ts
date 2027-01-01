import { describe, expect, it } from "vitest";
import { isSame } from "@/shared/utils/same.ts";
import { combine } from "./combine.ts";
import { type Booking, type Plan, sampleTrip } from "./trip.ts";

const base = sampleTrip.plan;
const [first] = base.bookings;
if (!first) throw new Error("The sample needs a booking");
const later: Booking = { ...first, startsAt: "2030-01-05T17:00:00.000Z" };
const show: Booking = { ...first, id: "show", title: "Show", startsAt: "2030-01-05T19:00:00.000Z" };
const withBookings = (bookings: Booking[]): Plan => ({ ...base, bookings });
const without = base.bookings.filter(({ id }) => id !== first.id);

describe("Combining changes from two devices", () => {
  it("keeps both people's changes to different things", () => {
    const mine: Plan = {
      ...base,
      bookings: [...base.bookings, show],
      preferences: { ...base.preferences, maxWaitMinutes: 45 },
      parkByDay: { "2030-01-05": "disneyland-park" },
    };
    const theirs: Plan = {
      ...base,
      stay: { ...base.stay, hotelId: "hotel" },
      bookings: base.bookings.map((b) => (b.id === first.id ? later : b)),
      party: base.party.map((m, i) => (i === 0 ? { ...m, ageYears: 40 } : m)),
      preferences: { ...base.preferences, avoidThrills: true },
    };
    const { plan, clashes } = combine(base, mine, theirs);
    expect(clashes).toEqual([]);
    expect(plan).toMatchObject({
      stay: { hotelId: "hotel" },
      party: theirs.party,
      parkByDay: mine.parkByDay,
      preferences: { maxWaitMinutes: 45, avoidThrills: true },
    });
    expect(plan.bookings).toContainEqual(later);
    expect(plan.bookings).toContainEqual(show);
  });

  it("keeps a removal nobody disagreed with", () => {
    expect(combine(base, withBookings(without), base).plan.bookings).toEqual(without);
    expect(combine(base, base, withBookings(without)).plan.bookings).toEqual(without);
  });

  it("shows theirs and asks when both changed the same booking", () => {
    const mine = { ...first, title: "Mine" };
    const others = base.bookings.slice(1);
    const { plan, clashes } = combine(
      base,
      withBookings([mine, ...others]),
      withBookings([later, ...others]),
    );
    expect(plan.bookings).toContainEqual(later);
    expect(plan.bookings).not.toContainEqual(mine);
    expect(clashes).toEqual([{ about: "booking", id: first.id, mine }]);
  });

  it("asks when one person removed a booking the other changed", () => {
    const changed = withBookings([later, ...base.bookings.slice(1)]);
    const removed = withBookings(without);
    expect(combine(base, removed, changed)).toMatchObject({
      plan: { bookings: expect.arrayContaining([later]) },
      clashes: [{ about: "booking", id: first.id, mine: null }],
    });
    const other = combine(base, changed, removed);
    expect(other.plan.bookings).toEqual(without);
    expect(other.clashes).toEqual([{ about: "booking", id: first.id, mine: later }]);
  });

  it("asks when both moved the dates, and not when they agree", () => {
    const moved = (day: string): Plan => ({ ...base, dates: { first: day, last: day } });
    const { plan, clashes } = combine(base, moved("2030-02-01"), moved("2030-03-01"));
    expect(plan.dates?.first).toBe("2030-03-01");
    expect(clashes).toMatchObject([{ about: "dates", mine: { dates: { first: "2030-02-01" } } }]);
    expect(combine(base, moved("2030-02-01"), moved("2030-02-01")).clashes).toEqual([]);
  });

  it("lets the latest save win for small things both changed", () => {
    const wait = (maxWaitMinutes: number): Plan => ({
      ...base,
      preferences: { ...base.preferences, maxWaitMinutes },
    });
    const { plan, clashes } = combine(base, wait(20), wait(60));
    expect(plan.preferences.maxWaitMinutes).toBe(20);
    expect(clashes).toEqual([]);
  });

  it("ignores the order the database returns fields in", () => {
    expect(isSame({ a: 1, b: { c: [1, 2], d: null } }, { b: { d: null, c: [1, 2] }, a: 1 })).toBe(
      true,
    );
    expect(isSame({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
  });
});
