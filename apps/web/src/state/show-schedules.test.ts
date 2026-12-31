import { describe, expect, it } from "vitest";
import { askForShowSchedules, parseShowSchedules } from "./show-schedules.ts";

const PARK = "dae968d5-630d-4719-8b06-3d107e944401";
const child = (id: string, externalId: string, entityType = "SHOW") => ({
  id,
  name: `Example ${id}`,
  entityType,
  externalId,
  parentId: PARK,
});
const times = {
  schedule: [
    {
      type: "INFO",
      description: "Performance Time",
      openingTime: "2030-01-09T17:30:00+01:00",
      closingTime: "2030-01-09T17:50:00+01:00",
    },
  ],
};
const askFrom = (answers: Record<string, unknown>) => async (url: string) => {
  const key = Object.keys(answers).find((part) => url.includes(part));
  if (!key) throw new Error("Not found");
  return answers[key];
};
const children = {
  children: [
    child("parade", "P1GS01"),
    child("broken", "P1GS02"),
    child("meet", "P1MG01"),
    child("ride", "P1RA01", "ATTRACTION"),
  ],
};

describe("show times for later days", () => {
  it("reads each show's own schedule and names any it could not check", async () => {
    const body = await askForShowSchedules(askFrom({ "/children": children, "/parade/": times }));
    expect(parseShowSchedules(body, 1)).toEqual({
      status: "known",
      performances: [
        {
          code: "P1GS01",
          kind: "parade",
          name: "Example parade",
          park: "Disneyland Park",
          startsAt: "2030-01-09T16:30:00.000Z",
          durationMinutes: 20,
        },
      ],
      missingNames: ["Example broken"],
      measuredAt: 1,
    });
  });

  it("is unknown when no schedule could be read", async () => {
    const body = await askForShowSchedules(askFrom({ "/children": children }));
    expect(parseShowSchedules(body, 1)).toEqual({ status: "unknown" });
  });
});
