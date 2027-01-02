import type { Plan } from "@planner/trip";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkAccount, forgetAccount, signOut } from "@/features/auth/state/account.ts";
import { myDay, newEntry } from "@/features/day-plan/state/my-day.ts";
import { wishes } from "@/features/day-plan/state/wishes.ts";
import { loadTrip, saveTrip } from "@/features/trips/utils/trip-storage.ts";
import { type Booking, newTrip, sampleTrip, type Trip } from "../utils/trip.ts";
import { type Invitation, loadLibraries, type ServerTrip } from "./trip-library.ts";
import {
  createTripStore,
  everyTrip,
  hasUnsent,
  isAddingTrip,
  openSaved,
  openTripIn,
  type TripStore,
  tripCovering,
} from "./trip-store.ts";

const TODAY = "2030-01-05";
const FIRST = "11111111-1111-4111-8111-111111111111";
const SECOND = "22222222-2222-4222-8222-222222222222";
const ownTrip: Trip = { ...sampleTrip, stage: "own" };
const plan: Plan = {
  ...ownTrip.plan,
  dates: { first: "2030-02-01", last: "2030-02-03" },
  arrivesAt: null,
  leavesAt: null,
  bookings: [],
};
const lunch: Booking = {
  id: "lunch",
  kind: "meal",
  title: "Lunch",
  placeId: "example-restaurant",
  areaId: "main-street",
  arrivalBufferMinutes: 10,
  startsAt: "2030-02-01T12:00:00.000Z",
  durationMinutes: 60,
  partySize: 4,
};

const server = {
  email: "alex@example.com",
  trips: new Map<string, ServerTrip>(),
  refuses: undefined as number | undefined,
  isOffline: false,
  requests: [] as string[],
  invitations: [] as Invitation[],
};

const reply = (status: number, body: unknown) => Response.json(body, { status });

const answer = (path: string, method: string, sent: unknown) => {
  if (path === "/me")
    return reply(200, {
      email: server.email,
      name: "Alex Example",
      isAppOwner: false,
      canCreateTrips: true,
    });
  if (path === "/auth/sign-out") return reply(200, {});
  if (path === "/trips" && method === "GET")
    return reply(200, { trips: [...server.trips.values()], invitations: server.invitations });
  if (path === "/trips") {
    const { id, plan } = sent as { id: string; plan: Plan };
    const saved = server.trips.get(id) ?? { id, plan, role: "owner" as const, revision: 1 };
    server.trips.set(id, saved);
    return reply(200, saved);
  }
  if (path.startsWith("/invitations/")) {
    const invitation = server.invitations.find(({ id }) => path.includes(id));
    if (!invitation) return reply(404, { error: "not-found" });
    server.invitations = [];
    if (method === "DELETE") return reply(200, {});
    const shared: ServerTrip = { id: SECOND, role: "editor", plan, revision: 1 };
    server.trips.set(SECOND, shared);
    return reply(200, shared);
  }
  const id = path.replace("/trips/", "").replace("/people/me", "");
  const saved = server.trips.get(id);
  if (!saved) return reply(404, { error: "not-found" });
  if (method === "DELETE") {
    server.trips.delete(id);
    return reply(200, {});
  }
  const change = sent as { plan: Plan; baseRevision: number };
  if (change.baseRevision !== saved.revision) return reply(409, { current: saved });
  const next = { ...saved, plan: change.plan, revision: saved.revision + 1 };
  server.trips.set(id, next);
  return reply(200, next);
};

const elsewhere = (id: string, change: Partial<Plan>) => {
  const saved = server.trips.get(id);
  if (saved)
    server.trips.set(id, {
      ...saved,
      plan: { ...saved.plan, ...change },
      revision: saved.revision + 1,
    });
};

let store: TripStore;
let close = () => {};
const openApp = () => {
  close();
  store = createTripStore();
  close = store.subscribe(() => {});
};
const settle = (ms = 50) => vi.advanceTimersByTimeAsync(ms);
const signIn = async () => {
  await checkAccount();
  await settle();
};
const comeBack = async () => {
  window.dispatchEvent(new Event("online"));
  await settle();
};
const saved = () => openSaved(store.current());
const setBookings = (booking: Booking) => store.dispatch({ type: "save-booking", booking }, TODAY);

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse(`${TODAY}T12:00:00Z`) });
  localStorage.clear();
  myDay.forget();
  forgetAccount();
  Object.assign(server, {
    email: "alex@example.com",
    trips: new Map([[FIRST, { id: FIRST, role: "owner", plan, revision: 1 }]]),
    refuses: undefined,
    isOffline: false,
    requests: [],
    invitations: [],
  });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const path = url.replace("/api", "");
    const method = init.method ?? "GET";
    server.requests.push(`${method} ${path}`);
    if (server.isOffline) throw new TypeError("No signal");
    if (server.refuses) return reply(server.refuses, { error: "refused" });
    return answer(path, method, JSON.parse(String(init.body ?? "{}")));
  });
  openApp();
});

afterEach(() => {
  close();
  vi.useRealTimers();
});

it("opens the trip in the account when this device has none", async () => {
  await signIn();
  expect(openTripIn(store.current()).plan).toEqual(plan);
  expect(hasUnsent(store.current())).toBe(false);
});

it("keeps a trip on this device open until someone saves it, then saves it once", async () => {
  saveTrip(ownTrip);
  openApp();
  await signIn();
  expect(saved()).toBeUndefined();
  store.saveToAccount();
  await settle();
  expect(server.trips.size).toBe(2);
  expect(loadTrip()).toEqual(newTrip);
  expect(saved()).toMatchObject({ role: "owner", revision: 1 });
  expect(server.requests.filter((request) => request === "POST /trips")).toHaveLength(1);
});

it("sends an edit after a short pause", async () => {
  await signIn();
  setBookings(lunch);
  expect(hasUnsent(store.current())).toBe(true);
  await settle(1000);
  expect(server.trips.get(FIRST)?.plan.bookings).toEqual([lunch]);
  expect(hasUnsent(store.current())).toBe(false);
});

it("keeps edits made without signal through a restart, and sends them later", async () => {
  await signIn();
  server.isOffline = true;
  setBookings(lunch);
  await settle(1000);
  expect(store.current().progress).toBe("waiting");
  forgetAccount();
  openApp();
  expect(openTripIn(store.current()).plan.bookings).toEqual([lunch]);
  server.isOffline = false;
  await signIn();
  expect(server.trips.get(FIRST)?.plan.bookings).toEqual([lunch]);
});

it("combines edits made on two devices", async () => {
  await signIn();
  elsewhere(FIRST, { preferences: { ...plan.preferences, avoidThrills: true } });
  setBookings(lunch);
  await settle(1000);
  const expected = { bookings: [lunch], preferences: { avoidThrills: true } };
  expect(server.trips.get(FIRST)?.plan).toMatchObject(expected);
  expect(openTripIn(store.current()).plan).toMatchObject(expected);
});

it.each(["mine", "theirs"] as const)(
  "asks about dates changed twice, and keeps %s",
  async (keep) => {
    const mine = { first: "2030-03-01", last: "2030-03-02" };
    const theirs = { first: "2030-04-01", last: "2030-04-02" };
    await signIn();
    elsewhere(FIRST, { dates: theirs });
    store.dispatch({ type: "set-visit", dates: mine, arrivesAt: null, leavesAt: null }, TODAY);
    await settle(1000);
    const [clash] = saved()?.clashes ?? [];
    if (!clash) throw new Error("Expected a clash");
    const received = saved()?.datesReceived ?? 0;
    if (keep === "mine") {
      store.keepMine(clash, TODAY);
      expect(saved()?.datesReceived).toBe(received + 1);
    } else store.keepTheirs(clash);
    await settle(1000);
    expect(saved()?.clashes).toEqual([]);
    expect(server.trips.get(FIRST)?.plan.dates).toEqual(keep === "mine" ? mine : theirs);
  },
);

it("says so when the open trip is deleted elsewhere", async () => {
  await signIn();
  server.trips.delete(FIRST);
  await comeBack();
  expect(saved()).toBeUndefined();
  expect(store.current().lostTrip).toBe(true);
});

it("takes the trips off this device when someone signs out", async () => {
  await signIn();
  await signOut();
  expect(loadLibraries()).toEqual([]);
  expect(openTripIn(store.current())).toEqual(newTrip);
});

it("keeps the trips when a sign-in expires, and sends edits after signing in again", async () => {
  await signIn();
  server.refuses = 401;
  setBookings(lunch);
  await settle(1000);
  expect(openTripIn(store.current()).plan.bookings).toEqual([lunch]);
  server.refuses = undefined;
  await signIn();
  expect(server.trips.get(FIRST)?.plan.bookings).toEqual([lunch]);
});

it("takes the trips off this device when access is removed", async () => {
  await signIn();
  server.refuses = 403;
  await comeBack();
  expect(loadLibraries()).toEqual([]);
});

it("never shows or sends one person's trips as another's", async () => {
  await signIn();
  server.refuses = 401;
  setBookings(lunch);
  await settle(1000);
  server.refuses = undefined;
  server.email = "sam@example.com";
  server.trips = new Map([[SECOND, { id: SECOND, role: "owner", plan, revision: 1 }]]);
  server.requests = [];
  await signIn();
  expect(saved()?.id).toBe(SECOND);
  expect(server.requests.filter((request) => !request.startsWith("GET"))).toEqual([]);
  server.email = "alex@example.com";
  server.trips = new Map([[FIRST, { id: FIRST, role: "owner", plan, revision: 1 }]]);
  await signIn();
  expect(server.trips.get(FIRST)?.plan.bookings).toEqual([lunch]);
});

it("deletes a trip from the account, but not without signal", async () => {
  await signIn();
  server.isOffline = true;
  expect(await store.deleteOpen()).toBe(false);
  expect(saved()?.id).toBe(FIRST);
  server.isOffline = false;
  expect(await store.deleteOpen()).toBe(true);
  expect(server.trips.size).toBe(0);
  expect(store.current().lostTrip).toBe(false);
});

it("stops asking when the server keeps refusing", async () => {
  await signIn();
  server.refuses = 500;
  setBookings(lunch);
  server.requests = [];
  await settle(65_000);
  expect(server.requests.length).toBeLessThanOrEqual(4);
});

const invitation: Invitation = { id: SECOND, from: "Sam", dates: plan.dates };

it("opens a shared trip once it is accepted, and not before", async () => {
  server.invitations = [invitation];
  await signIn();
  expect(store.current().invitations).toEqual([invitation]);
  expect(saved()?.id).toBe(FIRST);
  expect(await store.accept(SECOND)).toBe("done");
  expect(store.current().invitations).toEqual([]);
  expect(saved()).toMatchObject({ id: SECOND, role: "editor" });
});

it("turns a trip down without opening it", async () => {
  server.invitations = [invitation];
  await signIn();
  expect(await store.turnDown(SECOND)).toBe("done");
  expect(store.current().invitations).toEqual([]);
  expect(saved()?.id).toBe(FIRST);
});

it("keeps an invitation when the answer can't be sent, and drops one that has ended", async () => {
  server.invitations = [invitation];
  await signIn();
  server.isOffline = true;
  expect(await store.accept(SECOND)).toBe("unreachable");
  expect(store.current().invitations).toEqual([invitation]);
  server.isOffline = false;
  server.invitations = [];
  expect(await store.accept(SECOND)).toBe("ended");
  expect(store.current().invitations).toEqual([]);
});

it("takes a trip off the device when its guest leaves", async () => {
  server.invitations = [invitation];
  await signIn();
  await store.accept(SECOND);
  expect(await store.leave(SECOND)).toBe(true);
  await comeBack();
  expect(loadLibraries()[0]?.trips.map(({ id }) => id)).toEqual([FIRST]);
  expect(store.current().lostTrip).toBe(false);
});

const datesOf = () => everyTrip(store.current()).map(({ trip }) => trip.plan.dates?.first);
const openDates = () => openTripIn(store.current()).plan.dates;
const ride = { kind: "ride", placeId: "dumbo", name: "Dumbo" } as const;
const saveOn = (day: string) => {
  myDay.save(newEntry(ride, { someTimeOn: day }, `${TODAY}T12:00:00.000Z`));
};
const later: Trip = { ...ownTrip, plan };

it("starts a trip of one day beside a later one on this device, and can take it back", () => {
  saveTrip(later);
  openApp();
  const { undoStart } = store.openTripFor(TODAY);
  expect(openTripIn(store.current())).toMatchObject({
    stage: "own",
    plan: { dates: { first: TODAY, last: TODAY }, stay: { hotelId: null }, party: plan.party },
  });
  expect(datesOf()).toEqual([TODAY, "2030-02-01"]);
  openApp();
  expect(datesOf()).toEqual([TODAY, "2030-02-01"]);
  expect(undoStart).toBeTypeOf("function");
});

it("goes back to the trip that was open when the start is undone", () => {
  saveTrip(later);
  openApp();
  store.openTripFor(TODAY).undoStart?.();
  expect(datesOf()).toEqual(["2030-02-01"]);
  expect(openDates()).toEqual(plan.dates);
});

it("joins the trip a day already belongs to", () => {
  saveTrip(later);
  openApp();
  expect(store.openTripFor("2030-02-02").undoStart).toBeNull();
  expect(datesOf()).toHaveLength(1);
});

it("saves a started trip to the account, and undoes it there too", async () => {
  await signIn();
  const { undoStart } = store.openTripFor(TODAY);
  await settle();
  expect(server.trips.size).toBe(2);
  undoStart?.();
  await settle();
  expect([...server.trips.keys()]).toEqual([FIRST]);
  expect(saved()?.id).toBe(FIRST);
});

it("deletes what was saved on a trip's days, unless another trip has that day", async () => {
  saveTrip({ ...later, plan: { ...plan, dates: { first: TODAY, last: "2030-02-01" } } });
  openApp();
  for (const day of [TODAY, "2030-02-01", "2030-03-01"]) saveOn(day);
  store.addAnother();
  const visit = { dates: { first: "2030-02-01", last: "2030-02-02" }, arrivesAt: null };
  store.dispatch({ type: "set-visit", ...visit, leavesAt: null }, TODAY);
  store.dispatch({ type: "finish-setup" }, TODAY);
  store.open(tripCovering(store.current(), TODAY)?.id ?? "");
  await store.deleteOpen();
  expect(myDay.current().items.map(({ day }) => day)).toEqual(["2030-02-01", "2030-03-01"]);
});

it("keeps a half-added trip while another one is open", () => {
  saveTrip(later);
  openApp();
  store.addAnother();
  store.dispatch(
    { type: "set-visit", dates: { first: TODAY, last: TODAY }, arrivesAt: null, leavesAt: null },
    TODAY,
  );
  store.open(everyTrip(store.current())[0]?.id ?? "");
  expect(openDates()).toEqual(plan.dates);
  expect(isAddingTrip(store.current())).toBe(true);
  store.addAnother();
  expect(openDates()).toEqual({ first: TODAY, last: TODAY });
  store.dispatch({ type: "remove-trip" }, TODAY);
  expect(openDates()).toEqual(plan.dates);
});

it("opens today's trip at the start of a visit, and the next one after that", () => {
  saveTrip(later);
  openApp();
  store.openTripFor(TODAY);
  store.open(tripCovering(store.current(), "2030-02-01")?.id ?? "");
  openApp();
  expect(openDates()?.first).toBe(TODAY);
  vi.setSystemTime(Date.parse("2030-01-06T12:00:00Z"));
  openApp();
  expect(openDates()?.first).toBe("2030-02-01");
});

it("turns old ride plans with no time into wishes, apart from today's", () => {
  saveTrip({ ...later, plan: { ...plan, dates: { first: TODAY, last: "2030-02-02" } } });
  for (const day of [TODAY, "2030-02-01"]) saveOn(day);
  openApp();
  expect(myDay.current().items.map(({ day }) => day)).toEqual([TODAY]);
  expect(wishes.current().items).toEqual([
    {
      tripId: tripCovering(store.current(), TODAY)?.id,
      rideId: ride.placeId,
      name: ride.name,
      day: "2030-02-01",
    },
  ]);
});

it("deletes a trip's wishes with it", async () => {
  saveTrip(later);
  openApp();
  const { tripId } = store.openTripFor(later.plan.dates?.first ?? "");
  wishes.save({ tripId, rideId: "example", name: "Example Ride", day: null });
  await store.deleteOpen();
  expect(wishes.current().items).toEqual([]);
});
