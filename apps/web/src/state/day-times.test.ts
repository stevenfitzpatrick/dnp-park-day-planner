import { describe, expect, it } from "vitest";
import {
  bookingProgress,
  describeHours,
  evenGap,
  hoursOn,
  howSoon,
  parkHoursFor,
  showsOnDay,
  showTimeline,
} from "./day-times.ts";
import { parkHours } from "./park-hours.ts";
import { bookingsOn, sampleTrip } from "./trip.ts";

const paris = (time: string, date = "2030-01-05") =>
  new Date(`${date}T${time}:00+01:00`).toISOString();
const performance = (name: string, startsAt: string) => ({
  code: name,
  kind: "show" as const,
  name,
  park: "Disneyland Park",
  startsAt,
});
const [booking] = sampleTrip.plan.bookings;
if (!booking) throw new Error("The sample trip needs a booking");

describe("bookings on a day", () => {
  it("leaves out bookings for other days", () => {
    expect(bookingsOn(sampleTrip, sampleTrip.day)).toEqual(sampleTrip.plan.bookings);
    expect(bookingsOn(sampleTrip, "2030-01-05")).toEqual([]);
  });
});

describe("park hours for a day", () => {
  const schedule = {
    park: { id: "p", name: "Park" },
    days: [{ opensAt: paris("09:30"), closesAt: paris("01:00", "2030-01-06") }],
    earlyEntry: [{ opensAt: paris("08:30"), closesAt: paris("09:30") }],
  };

  it("finds the hours and early entry, or nothing if not published", () => {
    expect(hoursOn(schedule, "2030-01-05")).toMatchObject({ earlyEntryFrom: paris("08:30") });
    expect(hoursOn(schedule, "2030-01-06")).toBeNull();
  });

  it("asks for the month only when the shared feed does not reach the day", () => {
    expect(parkHoursFor("2030-01-05", "2030-01-05")).toBe(parkHours);
    expect(parkHoursFor("2030-02-01", "2030-01-05")).toBe(parkHours);
    const later = parkHoursFor("2030-02-20", "2030-01-05");
    expect(later).not.toBe(parkHours);
    expect(parkHoursFor("2030-02-21", "2030-01-05")).toBe(later);
    expect(parkHoursFor("2030-01-04", "2030-01-05")).not.toBe(parkHours);
  });

  it.each([
    [paris("09:00"), "Opens in 30 min"],
    [paris("09:30"), "Closes in 15 h 30 min"],
    [paris("00:30", "2030-01-06"), "Closes in 30 min"],
    [paris("01:00", "2030-01-06"), "Closed for the day"],
    [paris("20:00", "2030-01-04"), "Opens tomorrow"],
    [paris("20:00", "2030-01-01"), "Opens in 4 days"],
  ])("at %s says %s", (now, words) => {
    expect(
      describeHours({ opensAt: paris("09:30"), closesAt: paris("01:00", "2030-01-06") }, now),
    ).toBe(words);
  });
});

describe("shows on a day", () => {
  const list = [
    performance("Early", paris("10:00")),
    performance("Often", paris("11:00")),
    performance("Late", paris("13:00")),
    performance("Often", paris("14:00")),
    performance("Often", paris("15:00")),
    performance("Late", paris("13:00", "2030-01-06")),
  ];

  it("lists what is still to come by next start, and what has finished", () => {
    const { upcoming, finished } = showsOnDay(list, "2030-01-05", paris("12:00"));
    expect(upcoming).toMatchObject([
      { name: "Late", next: paris("13:00"), later: [] },
      { name: "Often", next: paris("14:00"), later: [paris("15:00")] },
    ]);
    expect(finished).toBe(1);
  });

  it("names a gap only for a long, regular run", () => {
    const at = (...times: string[]) => times.map((time) => paris(time));
    expect(evenGap(at("10:00", "10:20", "10:40", "11:00"))).toBe(20);
    expect(evenGap(at("10:00", "10:20", "10:40"))).toBeNull();
    expect(evenGap(at("10:00", "10:20", "10:40", "11:30"))).toBeNull();
  });
});

describe("bookings against the real time", () => {
  const lunch = { ...booking, startsAt: paris("12:15"), durationMinutes: 60 };

  it.each([
    ["12:15", "ahead"],
    ["12:16", "started"],
    ["13:15", "over"],
  ])("at %s is %s", (time, progress) => {
    expect(bookingProgress(lunch, paris(time))).toBe(progress);
  });

  it("counts minutes on the day and days before it", () => {
    expect(howSoon(lunch.startsAt, paris("11:15"))).toBe("in 1 h");
    expect(howSoon(lunch.startsAt, paris("23:00", "2030-01-04"))).toBe("tomorrow");
    expect(howSoon(lunch.startsAt, paris("23:00", "2030-01-02"))).toBe("in 3 days");
  });
});

describe("show timeline", () => {
  const timelineOf = (now: string, ...times: string[]) =>
    showTimeline(
      showsOnDay(
        times.map((time) => performance("Lion", paris(time))),
        "2030-01-05",
        paris(now),
      ).upcoming,
      paris(now),
    );

  it("places now, the hours and each time along the day", () => {
    const timeline = timelineOf("15:25", "16:00", "18:45");
    expect(timeline?.nowAt).toBeCloseTo((100 * 25) / 240);
    expect(timeline?.hours.map(({ instant }) => instant)).toEqual(
      ["15:00", "16:00", "17:00", "18:00"].map((time) => paris(time)),
    );
    expect(timeline?.shows[0]?.marks).toEqual([
      { instant: paris("16:00"), at: 25, row: 0 },
      { instant: paris("18:45"), at: 93.75, row: 0 },
    ]);
  });

  it("drops a time to a second row when it would cover the one before", () => {
    const marks = timelineOf("09:00", "10:00", "10:40", "11:30", "22:00")?.shows[0]?.marks;
    expect(marks?.map(({ row }) => row)).toEqual([0, 1, 0, 0]);
  });

  it("shows only the ends of a show that repeats evenly", () => {
    const [show] = timelineOf("10:00", "11:00", "11:30", "12:00", "12:30")?.shows ?? [];
    expect(show?.gap).toBe(30);
    expect(show?.marks.map(({ instant }) => instant)).toEqual([paris("11:00"), paris("12:30")]);
  });

  it("has nothing to draw once the shows are over", () => {
    expect(timelineOf("23:00", "11:00")).toBeNull();
  });
});
