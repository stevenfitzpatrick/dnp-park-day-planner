import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parkHours } from "./park-hours.ts";
import { resortLive } from "./resort-live.ts";
import { rideHours } from "./ride-hours.ts";

const PARKS = ["dae968d5-630d-4719-8b06-3d107e944401", "ca888437-ebb4-4d50-aed2-d227f7096968"];
const MINUTE = 60_000;
const paris = (time: string, date = "2030-01-05") => Date.parse(`${date}T${time}:00+01:00`);
const period = (type: string, date: string, from: string, to: string) => ({
  type,
  openingTime: `${date}T${from}:00+01:00`,
  closingTime: `${date}T${to}:00+01:00`,
});
const day = (date: string) => [
  period("EXTRA_HOURS", date, "08:00", "09:00"),
  period("OPERATING", date, "09:00", "22:00"),
];

let schedule = [...day("2030-01-05"), ...day("2030-01-06")];
let showDate: string | null = null;
let stopAll: (() => void)[] = [];
const asked: string[] = [];
const count = (end: string) => asked.filter((url) => url.endsWith(end)).length;
const pass = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * MINUTE);
const showPage = (state: DocumentVisibilityState) => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  document.dispatchEvent(new Event("visibilitychange"));
};

const liveNow = () => {
  const parisDay = new Date(Date.now() + 60 * MINUTE).toISOString().slice(0, 10);
  return {
    liveData: [
      ...PARKS.map((parkId) => ({
        entityType: "ATTRACTION",
        id: `ride-${parkId}`,
        name: "Example Ride",
        parkId,
        status: "CLOSED",
      })),
      {
        entityType: "SHOW",
        name: "Example Parade",
        externalId: "P1GS01",
        parkId: PARKS[0],
        status: "OPERATING",
        showtimes: [{ startTime: `${showDate ?? parisDay}T17:30:00+01:00` }],
      },
    ],
  };
};

const watchFrom = async (time: number) => {
  vi.setSystemTime(time);
  stopAll.push(resortLive.subscribe(() => {}));
  await pass(0);
};

beforeEach(() => {
  vi.useFakeTimers();
  asked.length = 0;
  schedule = [...day("2030-01-05"), ...day("2030-01-06")];
  showDate = null;
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    if (url.endsWith("/live")) return Response.json(liveNow());
    if (url.endsWith("a-ride/schedule")) return Response.json({ schedule });
    return Response.json({ parks: PARKS.map((id) => ({ id, schedule })) });
  });
});
afterEach(() => {
  for (const stop of stopAll) stop();
  stopAll = [];
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("live checks while the parks are closed", () => {
  it("carries on every 5 minutes while a park is open", async () => {
    await watchFrom(paris("15:00"));
    await pass(30);
    expect(count("/live")).toBe(7);
  });

  it("stops half an hour after closing", async () => {
    await watchFrom(paris("21:55"));
    await pass(40);
    const afterClosing = count("/live");
    await pass(80);
    expect(count("/live")).toBe(afterClosing);
    expect(resortLive.current().status).toBe("known");
  });

  it("asks once when opened at night, once for the new day, then before Extra Magic Time", async () => {
    await watchFrom(paris("23:00"));
    await pass(55);
    expect(count("/live")).toBe(1);
    await pass(15);
    expect(count("/live")).toBe(2);
    await pass(7 * 60);
    expect(count("/live")).toBe(2);
    await pass(40);
    expect(Date.now()).toBe(paris("07:50", "2030-01-06"));
    expect(count("/live")).toBeGreaterThan(4);
  });

  it("looks again only once an hour until the new day's shows are listed", async () => {
    showDate = "2030-01-05";
    await watchFrom(paris("01:00", "2030-01-06"));
    await pass(125);
    expect(count("/live")).toBe(3);
  });

  it("still pauses when last night has dropped out of the hours", async () => {
    schedule = day("2030-01-06");
    await watchFrom(paris("00:30", "2030-01-06"));
    await pass(6 * 60);
    expect(count("/live")).toBe(1);
  });

  it("does not trust a daytime reading at night", async () => {
    await watchFrom(paris("18:00"));
    showPage("hidden");
    await pass(5 * 60);
    expect(count("/live")).toBe(1);
    showPage("visible");
    await pass(0);
    expect(count("/live")).toBe(2);
    await pass(30);
    expect(count("/live")).toBe(2);
  });

  it("keeps asking when the park hours are unknown", async () => {
    schedule = [];
    await watchFrom(paris("23:00"));
    await pass(30);
    expect(parkHours.current().status).toBe("known");
    expect(count("/live")).toBe(7);
  });

  it("can still be asked by hand", async () => {
    await watchFrom(paris("23:00"));
    await pass(10);
    expect(await resortLive.refreshNow()).toBe("updated");
    expect(count("/live")).toBe(2);
  });

  it("pauses each ride's own hours too, and picks them up in the morning", async () => {
    await watchFrom(paris("23:00"));
    stopAll.push(rideHours("a-ride").subscribe(() => {}));
    await pass(8 * 60);
    expect(count("a-ride/schedule")).toBe(1);
    expect(rideHours("a-ride").current().status).toBe("known");
    await pass(40);
    expect(count("a-ride/schedule")).toBe(2);
  });
});
