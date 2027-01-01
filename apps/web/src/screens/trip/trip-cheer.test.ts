import { expect, it } from "vitest";
import { tripCheer } from "./trip-cheer.ts";

const fourDays = { first: "2030-03-09", last: "2030-03-12" };
const oneDay = { first: "2030-03-09", last: "2030-03-09" };

it.each([
  ["2029-12-30", fourDays, null],
  ["2030-03-07", fourDays, null],
  ["2030-03-08", fourDays, null],
  ["2030-03-09", fourDays, "Day 1 of 4. Have a magical day!"],
  ["2030-03-12", fourDays, "Day 4 of 4. Have a magical day!"],
  ["2030-03-13", fourDays, "What a trip! Where to next?"],
  ["2030-03-08", oneDay, null],
  ["2030-03-09", oneDay, "Today's the day. Have a magical time!"],
  ["2030-03-10", oneDay, "What a trip! Where to next?"],
])("on %s", (today, dates, words) => {
  expect(tripCheer(dates, today)).toBe(words);
});
