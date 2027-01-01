import { describe, expect, it } from "vitest";
import { bookingsOn, sampleTrip } from "@/features/trips/utils/trip.ts";
import {
  bookingProgress,
  describeHours,
  evenGap,
  hoursByPark,
  hoursOn,
  howSoon,
  parkHoursFor,
  partsOfDay,
  showsOnDay,
} from "./day-times.ts";
import { parkHours } from "./park-hours.ts";

const paris = (time: string, date = "2030-01-05") =>
  new Date(`${date}T${time}:00+01:00`).toISOString();
const performance = (name: string, startsAt: string) => ({
  code: name,
  kind: "show" as const,
  name,
  park: "Disneyland Park",
  startsAt,
  durationMinutes: null,
});
const [booking] = sampleTrip.plan.bookings;
if (!booking) throw new Error("The sample trip needs a booking");

describe("bookings on a day", () => {
  it("leaves out bookings for other days", () => {
    expect(bookingsOn(sampleTrip, sampleTrip.day)).toEqual(sampleTrip.plan.bookings);
    expect(bookingsOn(sampleTrip, "2030-01-05")).toEqual([]);
  });
});

describe("the parks' hours together", () => {
  const schedule = (name: string, closes: string) => ({
    park: { id: name, name },
    days: [{ opensAt: paris("09:30"), closesAt: paris(closes) }],
    earlyEntry: [],
  });
  const names = (...parks: Parameters<typeof hoursByPark>[0]) =>
    hoursByPark(parks, "2030-01-05").map(({ name }) => name);

  it("names the parks only when their hours differ", () => {
    expect(names(schedule("One", "22:00"), schedule("Two", "22:00"))).toEqual([null]);
    expect(names(schedule("One", "22:00"), schedule("Two", "21:00"))).toEqual(["One", "Two"]);
  });

  it("keeps to the chosen park", () => {
    const both = [schedule("One", "22:00"), schedule("Two", "22:00")];
    expect(hoursByPark(both, "2030-01-05", "Two")).toMatchObject([{ name: "Two" }]);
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
      { name: "Late", next: paris("13:00"), later: [], hasStarted: false },
      { name: "Often", next: paris("14:00"), later: [paris("15:00")], hasStarted: true },
    ]);
    expect(finished).toBe(1);
  });

  it("groups shows by how soon they start today, and by time of day later on", () => {
    const list = [
      performance("Now", paris("12:30")),
      performance("Edge", paris("13:00")),
      performance("After", paris("13:01")),
      performance("Night", paris("18:00")),
    ];
    const names = (now: string | null) =>
      partsOfDay(showsOnDay(list, "2030-01-05", paris("12:00")).upcoming, now).map(
        ({ name, shows }) => [name, shows.map((show) => show.name)],
      );
    expect(names(paris("12:00"))).toEqual([
      ["Starting within the hour", ["Now", "Edge"]],
      ["Later today", ["After"]],
      ["This evening", ["Night"]],
    ]);
    expect(names(null)).toEqual([
      ["Afternoon", ["Now", "Edge", "After"]],
      ["Evening", ["Night"]],
    ]);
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
