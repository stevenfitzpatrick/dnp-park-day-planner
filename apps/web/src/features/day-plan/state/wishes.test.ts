import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkAccount, forgetAccount } from "@/features/auth/state/account.ts";
import { wishes } from "./wishes.ts";

const TRIP = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const RIDE = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const wish = { tripId: TRIP, rideId: RIDE, name: "Example Ride", day: null };

const server = new Map<string, unknown>();
let stop = () => {};

beforeEach(() => {
  vi.useFakeTimers();
  server.clear();
  forgetAccount();
  vi.stubGlobal("fetch", async (url: string, { method = "GET", body }: RequestInit = {}) => {
    const path = url.replace("/api", "");
    if (path === "/me")
      return Response.json({
        email: "alex@example.com",
        name: "Alex Example",
        isAppOwner: false,
        canCreateTrips: true,
      });
    if (path === "/wishes") return Response.json({ wishes: [...server.values()] });
    const key = path.replace("/wishes/", "");
    const [tripId, rideId] = key.split("/");
    if (method === "PUT") server.set(key, { tripId, rideId, ...JSON.parse(String(body)) });
    if (method === "DELETE") server.delete(key);
    return Response.json({});
  });
});

afterEach(() => {
  stop();
  forgetAccount();
  vi.useRealTimers();
});

const settle = () => vi.advanceTimersByTimeAsync(0);

it("moves into the account on sign-in, then follows each change", async () => {
  stop = wishes.subscribe(() => {});
  wishes.save(wish);
  await checkAccount();
  await settle();
  expect([...server.values()]).toEqual([wish]);
  wishes.save({ ...wish, day: "2030-01-05" });
  await settle();
  expect([...server.values()]).toEqual([{ ...wish, day: "2030-01-05" }]);
  wishes.forgetTrip(TRIP);
  await settle();
  expect(server.size).toBe(0);
});

it("keeps a ride once per trip", () => {
  const other = { ...wish, tripId: "9b2d3c1a-0000-4000-8000-000000000000" };
  for (const saved of [wish, other, { ...wish, day: "2030-01-05" }]) wishes.save(saved);
  expect(wishes.current().items).toEqual([{ ...wish, day: "2030-01-05" }, other]);
});
