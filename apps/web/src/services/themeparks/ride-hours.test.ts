import { sampleSnapshot } from "@planner/planning-engine/fixtures";
import { describe, expect, it } from "vitest";
import { rideFacts } from "./catalog/ride-facts.ts";
import { feedIdByRide, notRideIds } from "./catalog/ride-feed.ts";
import { describeClosing, parseRideHours } from "./ride-hours.ts";

const day = (date: string, from: string, until: string, untilDate = date, type = "OPERATING") => ({
  date,
  type,
  openingTime: `${date}T${from}:00+01:00`,
  closingTime: `${untilDate}T${until}:00+01:00`,
});
const at = (time: string) => new Date(`${time}:00+01:00`).toISOString();
const read = (...schedule: object[]) => parseRideHours({ schedule }, 0);
const normalDay = read(day("2030-01-05", "09:30", "17:00"), day("2030-01-06", "09:30", "21:00"));

describe("a ride's closing time", () => {
  it("says how long an open ride stays open", () => {
    expect(describeClosing(normalDay, "open", at("2030-01-05T12:00"))).toBe("Open until 17:00");
  });

  it.each(["down", "closed", "refurbishment", "unknown"] as const)(
    "does not call a ride open when it is %s",
    (status) => {
      expect(describeClosing(normalDay, status, at("2030-01-05T12:00"))).toBe(
        "Planned hours end at 17:00",
      );
    },
  );

  it("does not promise an open ride before opening or after closing", () => {
    expect(describeClosing(normalDay, "open", at("2030-01-05T08:00"))).toBe(
      "Planned hours end at 17:00",
    );
    expect(describeClosing(normalDay, "open", at("2030-01-05T17:00"))).toBe(
      "Planned hours ended at 17:00",
    );
  });

  it("follows a day that ends after midnight", () => {
    const lateNight = read(
      day("2030-01-05", "09:30", "00:50", "2030-01-06"),
      day("2030-01-06", "09:30", "21:00"),
    );
    expect(describeClosing(lateNight, "open", at("2030-01-06T00:30"))).toBe("Open until 00:50");
    expect(describeClosing(lateNight, "closed", at("2030-01-06T01:00"))).toBe(
      "Planned hours end at 21:00",
    );
  });

  it("ignores performance times and says when nothing is listed", () => {
    const performance = day("2030-01-05", "12:30", "12:31", "2030-01-05", "INFO");
    expect(describeClosing(read(performance), "closed", at("2030-01-05T12:00"))).toBe(
      "No hours listed today",
    );
    expect(describeClosing(read(), "closed", at("2030-01-05T12:00"))).toBe("No hours listed today");
  });

  it.each([
    ["an error message", { error: "Limit" }],
    ["a missing closing time", { schedule: [{ type: "OPERATING", openingTime: null }] }],
    ["hours that run backwards", { schedule: [day("2030-01-05", "17:00", "09:30")] }],
  ])("is unknown with %s", (_, body) => {
    const hours = parseRideHours(body, 0);
    expect(describeClosing(hours, "open", at("2030-01-05T12:00"))).toBe("Closing time unknown");
  });
});

describe("ride facts", () => {
  it("leaves out walk-throughs", () => {
    expect([...rideFacts.keys()].filter((id) => notRideIds.has(id))).toEqual([]);
  });

  it("agrees with the rides the planner uses", () => {
    for (const { id, minHeightCm, intensity } of sampleSnapshot.activities) {
      const facts = rideFacts.get(feedIdByRide[id] ?? "");
      expect({ id, minHeightCm: facts?.minHeightCm, thrill: facts?.kind === "thrill" }).toEqual({
        id,
        minHeightCm,
        thrill: intensity === "thrill",
      });
    }
  });
});
