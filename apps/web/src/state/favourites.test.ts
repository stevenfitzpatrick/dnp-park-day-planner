import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkAccount, forgetAccount, signOut } from "./account.ts";
import { favourites, hasUnsentFavourites, toPlannerIds } from "./favourites.ts";
import { TRIP_KEY } from "./storage.ts";

const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const FROZEN = "630e2675-f9fc-4984-ba83-03daf5fc89ed";

const server = { email: "alex@example.com", rideIds: new Set<string>(), isOffline: false };

const answer = (path: string, method: string) => {
  if (path === "/me")
    return Response.json({
      email: server.email,
      name: "Alex Example",
      isAppOwner: false,
      canCreateTrips: true,
    });
  if (path === "/auth/sign-out") return Response.json({});
  if (path === "/favourites") return Response.json({ rideIds: [...server.rideIds] });
  const id = path.replace("/favourites/", "");
  if (method === "PUT") server.rideIds.add(id);
  else server.rideIds.delete(id);
  return new Response(null, { status: 204 });
};

let stop = () => {};
const start = () => {
  stop = favourites.subscribe(() => {});
};
const reopen = () => {
  stop();
  favourites.forget();
  forgetAccount();
  start();
};
const settle = () => vi.advanceTimersByTimeAsync(0);
const rideIds = () => favourites.current().rideIds;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  favourites.forget();
  forgetAccount();
  Object.assign(server, {
    email: "alex@example.com",
    rideIds: new Set<string>(),
    isOffline: false,
  });
  vi.stubGlobal("fetch", async (url: string, { method = "GET" }: RequestInit = {}) => {
    if (server.isOffline) throw new Error("Offline");
    return answer(url.replace("/api", ""), method);
  });
});

afterEach(() => {
  stop();
  forgetAccount();
  vi.useRealTimers();
});

it("keeps favourites on this device when signed out", async () => {
  start();
  favourites.choose(DUMBO, true);
  favourites.choose(FROZEN, true);
  favourites.choose(DUMBO, false);
  await settle();
  reopen();
  expect(rideIds()).toEqual([FROZEN]);
  expect(server.rideIds.size).toBe(0);
});

it("carries over the ones picked on a trip kept in this browser, once", () => {
  const preferences = { favouriteIds: ["big-thunder", "no-such-ride"] };
  localStorage.setItem(TRIP_KEY, JSON.stringify({ plan: { preferences } }));
  start();
  expect(rideIds()).toEqual([BIG_THUNDER]);
  favourites.choose(BIG_THUNDER, false);
  reopen();
  expect(rideIds()).toEqual([]);
});

it("adds this device's favourites to the account on signing in", async () => {
  server.rideIds.add(FROZEN);
  start();
  favourites.choose(DUMBO, true);
  await checkAccount();
  await settle();
  expect([...server.rideIds]).toEqual([FROZEN, DUMBO]);
  expect(rideIds()).toEqual([FROZEN, DUMBO]);
  expect(hasUnsentFavourites(favourites.current())).toBe(false);
});

it("sends a change made without signal once it is back", async () => {
  server.rideIds.add(FROZEN);
  start();
  await checkAccount();
  await settle();
  server.isOffline = true;
  favourites.choose(DUMBO, true);
  favourites.choose(FROZEN, false);
  await settle();
  expect(rideIds()).toEqual([DUMBO]);
  expect([...server.rideIds]).toEqual([FROZEN]);
  server.isOffline = false;
  await vi.advanceTimersByTimeAsync(30_000);
  expect([...server.rideIds]).toEqual([DUMBO]);
  expect(hasUnsentFavourites(favourites.current())).toBe(false);
});

it("takes them off the device on signing out, and never gives them to someone else", async () => {
  start();
  await checkAccount();
  favourites.choose(DUMBO, true);
  await settle();
  await signOut();
  expect(rideIds()).toEqual([]);
  expect([...server.rideIds]).toEqual([DUMBO]);
  await checkAccount();
  await settle();
  expect(rideIds()).toEqual([DUMBO]);
  Object.assign(server, { email: "sam@example.com", rideIds: new Set() });
  await checkAccount();
  await settle();
  expect(rideIds()).toEqual([]);
  expect(server.rideIds.size).toBe(0);
});

it("gives the planner only the rides it knows", () => {
  expect(toPlannerIds([FROZEN, DUMBO])).toEqual(["dumbo"]);
});
