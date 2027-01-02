import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkAccount, forgetAccount, signOut } from "@/features/auth/state/account.ts";
import { type DayEntry, doneRideIds, entryMadeBy, myDay, newEntry, rideGoes } from "./my-day.ts";

const NOW = "2030-07-05T14:00:00.000Z";
const TODAY = "2030-07-05";
const ride = { kind: "ride", placeId: "example", name: "Example Ride" } as const;
const show = { kind: "show", placeId: "P1", name: "Example Show" } as const;

const server = { entries: new Map<string, unknown>(), isOffline: false };
let stop = () => {};

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse(NOW) });
  localStorage.clear();
  myDay.forget();
  forgetAccount();
  Object.assign(server, { entries: new Map(), isOffline: false });
  vi.stubGlobal("fetch", async (url: string, { method = "GET", body }: RequestInit = {}) => {
    if (server.isOffline) throw new Error("Offline");
    const path = url.replace("/api", "");
    if (path === "/me")
      return Response.json({
        email: "alex@example.com",
        name: "Alex Example",
        isAppOwner: false,
        canCreateTrips: true,
      });
    if (path === "/day-entries") return Response.json({ entries: [...server.entries.values()] });
    const id = path.replace("/day-entries/", "");
    if (method === "PUT") server.entries.set(id, { id, ...JSON.parse(String(body)) });
    if (method === "DELETE") server.entries.delete(id);
    return Response.json({});
  });
});

afterEach(() => {
  stop();
  forgetAccount();
  vi.useRealTimers();
});

const start = () => {
  stop = myDay.subscribe(() => {});
};
const settle = () => vi.advanceTimersByTimeAsync(0);

it("moves the day into the account on sign-in, and off the device on sign-out", async () => {
  start();
  const entry = newEntry(ride, "now", NOW);
  myDay.save(entry);
  await checkAccount();
  await settle();
  expect(server.entries.get(entry.id)).toEqual(entry);
  expect(myDay.current()).toMatchObject({ items: [entry], unsent: {} });
  await signOut();
  expect(myDay.current()).toEqual({ owner: null, items: [], unsent: {} });
  expect(server.entries.size).toBe(1);
});

it("sends what was added and removed without signal once it is back", async () => {
  start();
  await checkAccount();
  await settle();
  const [kept, dropped] = [newEntry(ride, "now", NOW), newEntry(show, "now", NOW)];
  myDay.save(dropped);
  await settle();
  server.isOffline = true;
  myDay.save(kept);
  myDay.remove(dropped.id);
  await settle();
  expect(myDay.current().items).toEqual([kept]);
  server.isOffline = false;
  await vi.advanceTimersByTimeAsync(60_000);
  expect([...server.entries.values()]).toEqual([kept]);
});

it("starts empty when what was stored cannot be read", () => {
  localStorage.setItem("park-day-planner:my-day", '{"items":[{"id":1}]}');
  myDay.forget();
  expect(myDay.current().items).toEqual([]);
});

it.each<[Parameters<typeof newEntry>[1], Partial<DayEntry>]>([
  ["now", { day: TODAY, at: NOW, status: "done" }],
  [{ startsAt: "2030-07-05T15:00:00.000Z" }, { day: TODAY, status: "planned" }],
  [{ startsAt: "2030-07-05T13:00:00.000Z" }, { day: TODAY, status: "done" }],
  [{ startsAt: "2030-07-05T22:30:00.000Z" }, { day: "2030-07-06", status: "planned" }],
  [{ someTimeOn: "2030-07-08" }, { day: "2030-07-08", at: null, status: "planned" }],
  [{ someTimeOn: "2030-07-04" }, { day: "2030-07-04", at: null, status: "done" }],
])("works out the day and status of a tap for %j", (when, expected) => {
  expect(newEntry(ride, when, NOW)).toMatchObject(expected);
});

it("finds what a button added, without mixing up showings", () => {
  const five = { startsAt: "2030-07-05T15:00:00.000Z" };
  const entries = [newEntry(ride, "now", NOW), newEntry(show, five, NOW)];
  expect(entryMadeBy(entries, ride, "now", TODAY)).toBe(entries[0]);
  expect(entryMadeBy(entries, ride, "now", "2030-07-06")).toBeUndefined();
  expect(entryMadeBy(entries, show, five, TODAY)).toBe(entries[1]);
  expect(entryMadeBy(entries, show, { startsAt: NOW }, TODAY)).toBeUndefined();
  const tomorrow = { someTimeOn: "2030-07-06" };
  expect(entryMadeBy([newEntry(ride, tomorrow, NOW)], ride, "now", TODAY)).toBeUndefined();
  expect(doneRideIds(entries, TODAY)).toEqual(["example"]);
});

it("counts each go at a ride between two days, and nothing only planned", () => {
  const yesterday = newEntry(ride, { someTimeOn: "2030-07-04" }, NOW);
  const entries = [
    yesterday,
    newEntry(ride, "now", NOW),
    newEntry(ride, "now", NOW),
    newEntry(ride, { startsAt: "2030-07-05T15:00:00.000Z" }, NOW),
  ];
  expect(rideGoes(entries, { first: "2030-07-04", last: TODAY }).get("example")).toBe(3);
  expect(rideGoes(entries, { first: TODAY, last: TODAY }).get("example")).toBe(2);
});
