import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { nextStop, useNextStop } from "./next-stop.ts";

const today = "2030-01-05";
const on = (day: string) => renderHook(() => useNextStop(day)).result.current;
beforeEach(() => {
  localStorage.clear();
  nextStop.forget();
});

it("keeps each day's choice and early finishes apart", () => {
  nextStop.choose("ride", today);
  nextStop.finishBooking("lunch", today);
  expect(on(today)).toMatchObject({ entryId: "ride", finishedBookingIds: ["lunch"] });
  expect(on("2030-01-06")).toMatchObject({ entryId: null, finishedBookingIds: [] });
  nextStop.resumeBooking("lunch");
  expect(on(today).finishedBookingIds).toEqual([]);
  nextStop.choose("show", "2030-01-06");
  expect(on(today).entryId).toBe("ride");
  expect(on("2030-01-06").entryId).toBe("show");
});

it("lets go only of what was chosen", () => {
  nextStop.choose("ride", today);
  nextStop.letGo("a booking");
  expect(on(today).entryId).toBe("ride");
  nextStop.letGo("ride");
  expect(on(today).entryId).toBeNull();
});
