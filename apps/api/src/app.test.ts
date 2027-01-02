import { randomUUID } from "node:crypto";
import { PLAN_VERSION } from "@planner/trip";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import {
  account,
  dayEntry,
  dayMark,
  favouriteRide,
  rateLimit,
  requestCount,
  rideWish,
  session,
  trip,
  tripShare,
  user,
} from "./db/schema.ts";
import { REQUESTS_PER_MINUTE } from "./request-limit.ts";
import { APP_URL, OWNER, plan, startServer } from "./test/server.ts";

const FRIEND = "friend@example.com";
const RELATIVE = "relative@example.com";
const TRIP = "0b0f5c0e-6a53-4c0e-9a51-0d5f3a3f0001";
const OTHER_TRIP = "0b0f5c0e-6a53-4c0e-9a51-0d5f3a3f0002";

const newTrip = (id = TRIP) => ({ id, plan, planVersion: PLAN_VERSION });
const planFor = (maxWaitMinutes: number) => ({
  ...plan,
  preferences: { ...plan.preferences, maxWaitMinutes },
});

let server: Awaited<ReturnType<typeof startServer>>;

beforeAll(async () => {
  server = await startServer();
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await server.empty();
});

afterAll(() => server.close());

async function ownerWithTrip() {
  const owner = await server.signIn(OWNER);
  await owner("POST", "/api/trips", newTrip());
  return owner;
}

async function tripSharedWith(email: string) {
  const owner = await ownerWithTrip();
  await owner("POST", `/api/trips/${TRIP}/people`, { email });
  const guest = await server.signIn(email);
  await acceptAll(guest);
  return { owner, guest };
}

type Visitor = Awaited<ReturnType<typeof server.signIn>>;

const invitationsFor = async (person: Visitor) =>
  (await (await person("GET", "/api/trips")).json()).invitations;

async function acceptAll(person: Visitor) {
  for (const { id } of await invitationsFor(person))
    expect(await statusOf(person("POST", `/api/invitations/${id}/accept`))).toBe(200);
}

async function invitedFriend() {
  const owner = await ownerWithTrip();
  await owner("POST", "/api/invites", { email: FRIEND });
  return { owner, friend: await server.signIn(FRIEND) };
}

const statusOf = async (response: Promise<Response>) => (await response).status;

describe("signing in", () => {
  test("lets the app's owner in and sends them back to the trip", async () => {
    const response = await server.returnFromGoogle({ email: OWNER });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/trip");
    const cookie = response.headers.getSetCookie().find((value) => value.includes("session_token"));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toContain(`Max-Age=${90 * 24 * 60 * 60}`);
  });

  test("turns away someone who wasn't invited and keeps nothing about them", async () => {
    const response = await server.returnFromGoogle({ email: "stranger@example.com" });
    const target = new URL(response.headers.get("location") ?? "");
    expect(target.origin + target.pathname).toBe(`${APP_URL}/sign-in`);
    expect(target.searchParams.get("error")).toBe("not_invited");
    expect(await server.db.select().from(user)).toEqual([]);
    expect(await server.db.select().from(session)).toEqual([]);
  });

  test("turns away an address Google has not verified", async () => {
    const response = await server.returnFromGoogle({ email: OWNER, verified: false });
    expect(response.headers.get("location")).toContain("error=not_invited");
    expect(await server.db.select().from(user)).toEqual([]);
  });

  test("ignores capital letters in addresses", async () => {
    const owner = await server.signIn("Owner@Example.com");
    await owner("POST", "/api/invites", { email: " Friend@Example.com " });
    const friend = await server.signIn("friend@EXAMPLE.com");
    expect(await statusOf(friend("GET", "/api/me"))).toBe(200);
  });

  test("keeps no Google tokens or picture, on the first visit or later ones", async () => {
    await server.signIn(OWNER);
    await server.signIn(OWNER);
    const accounts = await server.db.select().from(account);
    expect(accounts).toHaveLength(1);
    expect(accounts[0]).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
    expect((await server.db.select().from(user))[0]?.image).toBeNull();
  });

  test("renews the 90 days when someone comes back", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2030-01-01T12:00:00Z") });
    const owner = await server.signIn(OWNER);
    vi.setSystemTime(new Date("2030-03-15T12:00:00Z"));
    const visit = await owner("GET", "/api/me");
    expect(visit.headers.getSetCookie().join()).toContain(`Max-Age=${90 * 24 * 60 * 60}`);
    vi.setSystemTime(new Date("2030-05-30T12:00:00Z"));
    expect(await statusOf(owner("GET", "/api/me"))).toBe(200);
    vi.setSystemTime(new Date("2030-09-30T12:00:00Z"));
    expect(await statusOf(owner("GET", "/api/me"))).toBe(401);
  });

  test("recovers when the first visit fails half way", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2030-01-01T12:00:00Z") });
    await server.db.execute("alter table account add constraint broken check (false)");
    const failed = await server.returnFromGoogle({ email: OWNER });
    await server.db.execute("alter table account drop constraint broken");
    expect(failed.headers.get("location")).toContain("error=");
    expect(await server.db.select().from(user)).toHaveLength(1);
    vi.setSystemTime(new Date("2030-01-01T12:02:00Z"));
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("GET", "/api/me"))).toBe(200);
    vi.setSystemTime(new Date("2030-01-01T12:04:00Z"));
    await server.signIn(OWNER);
    expect(await statusOf(owner("GET", "/api/me"))).toBe(200);
  });

  test("logs nothing about the person when their session can't be saved", async () => {
    const methods = ["debug", "error", "info", "log", "trace", "warn"] as const;
    const spies = methods.map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
    await server.db.execute("alter table session add constraint broken check (false)");
    const response = await server.returnFromGoogle({ email: OWNER });
    await server.db.execute("alter table session drop constraint broken");
    expect(response.headers.get("location")).toBe(`${APP_URL}/sign-in?error=server-error`);
    expect(spies.flatMap((spy) => spy.mock.calls)).toEqual([["Request failed:", "Error"]]);
  });

  test("ends the session on sign-out", async () => {
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("POST", "/api/auth/sign-out", {}))).toBe(200);
    expect(await statusOf(owner("GET", "/api/me"))).toBe(401);
  });

  test("limits repeated attempts, counted in the database", async () => {
    const attempt = () =>
      server.visitor("POST", "/api/auth/sign-in/social", {
        provider: "google",
        callbackURL: "/trip",
      });
    const statuses = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await attempt()).status);
    expect(statuses).toContain(429);
    expect((await server.db.select().from(rateLimit)).length).toBeGreaterThan(0);
  });

  test("refuses to send people to another website afterwards", async () => {
    const response = await server.visitor("POST", "/api/auth/sign-in/social", {
      provider: "google",
      callbackURL: "https://elsewhere.example/",
    });
    expect(response.status).toBe(403);
  });

  test.each([
    ["POST", "/api/auth/sign-up/email"],
    ["POST", "/api/auth/update-user"],
    ["POST", "/api/auth/link-social"],
    ["GET", "/api/auth/list-sessions"],
    ["GET", "/api/auth/get-session"],
  ])("does not offer %s %s", async (method, path) => {
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner(method, path, method === "POST" ? {} : undefined))).toBe(404);
  });
});

describe("without signing in", () => {
  test.each([
    ["GET", "/api/me"],
    ["DELETE", "/api/me"],
    ["GET", "/api/trips"],
    ["POST", "/api/trips"],
    ["PUT", `/api/trips/${TRIP}`],
    ["DELETE", `/api/trips/${TRIP}`],
    ["GET", `/api/trips/${TRIP}/people`],
    ["POST", `/api/trips/${TRIP}/people`],
    ["GET", "/api/invites"],
    ["POST", "/api/invites"],
  ])("refuses %s %s", async (method, path) => {
    expect(await statusOf(server.visitor(method, path))).toBe(401);
  });
});

test("refuses changes sent from another website", async () => {
  const response = await server.app.request(`${APP_URL}/api/trips`, {
    method: "POST",
    headers: { origin: "https://elsewhere.example", "content-type": "application/json" },
    body: "{}",
  });
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "wrong-origin" });
});

describe("saving a trip", () => {
  test("gives back the trip that was saved", async () => {
    const owner = await ownerWithTrip();
    const response = await owner("GET", "/api/trips");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { trips } = await response.json();
    expect(trips).toMatchObject([
      {
        id: TRIP,
        role: "owner",
        plan,
        planVersion: PLAN_VERSION,
        revision: 1,
        updatedBy: `Name of ${OWNER}`,
      },
    ]);
  });

  test("never stores an adult's height, and keeps a child's", async () => {
    const owner = await server.signIn(OWNER);
    const party = plan.party.map((person) => ({ ...person, heightCm: 120 }));
    await owner("POST", "/api/trips", { ...newTrip(), plan: { ...plan, party } });
    const [saved] = await server.db.select({ plan: trip.plan }).from(trip);
    expect(saved?.plan).toMatchObject({ party: [{ heightCm: null }, { heightCm: 120 }] });
  });

  test("saves once when a phone with poor signal sends the same trip twice", async () => {
    const owner = await ownerWithTrip();
    expect(await statusOf(owner("POST", "/api/trips", newTrip()))).toBe(200);
    expect(await server.db.select().from(trip)).toHaveLength(1);
  });

  test("refuses a change based on an older version and returns the newer one", async () => {
    const owner = await ownerWithTrip();
    const save = (minutes: number, baseRevision: number) =>
      owner("PUT", `/api/trips/${TRIP}`, {
        plan: planFor(minutes),
        planVersion: PLAN_VERSION,
        baseRevision,
      });
    expect(await (await save(45, 1)).json()).toMatchObject({ revision: 2, plan: planFor(45) });
    const late = await save(60, 1);
    expect(late.status).toBe(409);
    expect(await late.json()).toMatchObject({
      error: "out-of-date",
      current: { revision: 2, plan: planFor(45) },
    });
  });

  test("keeps only one of two changes sent at the same moment", async () => {
    const owner = await ownerWithTrip();
    const answers = await Promise.all(
      [40, 50].map((minutes) =>
        owner("PUT", `/api/trips/${TRIP}`, {
          plan: planFor(minutes),
          planVersion: PLAN_VERSION,
          baseRevision: 1,
        }),
      ),
    );
    expect(answers.map(({ status }) => status).toSorted()).toEqual([200, 409]);
  });

  test.each([
    ["a plan with missing parts", { id: TRIP, plan: { dates: null }, planVersion: PLAN_VERSION }],
    ["a version it doesn't know", { ...newTrip(), planVersion: 99 }],
    ["an id that isn't one", { ...newTrip(), id: "trip" }],
  ])("refuses %s", async (_, body) => {
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("POST", "/api/trips", body))).toBe(400);
  });

  const [adult] = plan.party;
  const booking = {
    id: "lunch",
    title: "Lunch",
    kind: "meal",
    placeId: "cafe",
    areaId: "fantasyland",
    startsAt: "2030-06-03T11:00:00.000Z",
    durationMinutes: 60,
    arrivalBufferMinutes: 10,
    partySize: null,
  };

  test.each([
    ["dates 31 days long", { dates: { first: "2030-06-01", last: "2030-07-01" } }],
    ["dates that end before they start", { dates: { first: "2030-06-03", last: "2030-06-02" } }],
    ["21 people", { party: Array.from({ length: 21 }, (_, i) => ({ ...adult, id: `${i}` })) }],
    [
      "201 bookings",
      { bookings: Array.from({ length: 201 }, (_, i) => ({ ...booking, id: `${i}` })) },
    ],
    ["a booking longer than a day", { bookings: [{ ...booking, durationMinutes: 1441 }] }],
    ["a very long title", { bookings: [{ ...booking, title: "x".repeat(201) }] }],
  ])("refuses a plan with %s, new or changed", async (_, change) => {
    const owner = await ownerWithTrip();
    const body = { plan: { ...plan, ...change }, planVersion: PLAN_VERSION };
    const created = owner("POST", "/api/trips", { id: OTHER_TRIP, ...body });
    expect(await statusOf(created)).toBe(400);
    const changed = owner("PUT", `/api/trips/${TRIP}`, { ...body, baseRevision: 1 });
    expect(await statusOf(changed)).toBe(400);
  });

  test("keeps one trip when the same new one arrives twice at once", async () => {
    const owner = await server.signIn(OWNER);
    const send = () => statusOf(owner("POST", "/api/trips", newTrip()));
    const statuses = await Promise.all([send(), send()]);
    expect(statuses.toSorted()).toEqual([200, 201]);
  });

  test("accepts the biggest trip the app can make", async () => {
    const owner = await server.signIn(OWNER);
    const biggest = {
      ...plan,
      dates: { first: "2030-06-01", last: "2030-06-30" },
      party: Array.from({ length: 20 }, (_, i) => ({ ...adult, id: `${i}` })),
      bookings: [{ ...booking, title: "x".repeat(60), durationMinutes: 300, partySize: 20 }],
    };
    const body = { ...newTrip(), plan: biggest };
    expect(await statusOf(owner("POST", "/api/trips", body))).toBe(201);
  });

  test("still opens a trip saved before there were limits", async () => {
    const owner = await ownerWithTrip();
    const long = { ...plan, dates: { first: "2030-06-01", last: "2030-08-01" } };
    await server.db.update(trip).set({ plan: long });
    const { trips } = await (await owner("GET", "/api/trips")).json();
    expect(trips).toMatchObject([{ plan: { dates: long.dates } }]);
  });

  test("refuses a very large request", async () => {
    const owner = await server.signIn(OWNER);
    const body = { ...newTrip(), padding: "x".repeat(200_000) };
    expect(await statusOf(owner("POST", "/api/trips", body))).toBe(413);
  });

  test("allows 20 trips each", async () => {
    const owner = await server.signIn(OWNER);
    const statuses = [];
    for (let i = 0; i < 21; i += 1)
      statuses.push(await statusOf(owner("POST", "/api/trips", newTrip(crypto.randomUUID()))));
    expect(statuses.filter((status) => status === 201)).toHaveLength(20);
    expect(statuses.at(-1)).toBe(409);
  });
});

describe("sharing a trip", () => {
  test("lets the invited person see and change it, and the owner gets the change", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    const { trips } = await (await guest("GET", "/api/trips")).json();
    expect(trips).toMatchObject([{ id: TRIP, role: "editor", plan }]);
    const change = { plan: planFor(45), planVersion: PLAN_VERSION, baseRevision: 1 };
    expect(await statusOf(guest("PUT", `/api/trips/${TRIP}`, change))).toBe(200);
    expect(await (await owner("GET", "/api/trips")).json()).toMatchObject({
      trips: [{ plan: planFor(45), revision: 2, updatedBy: `Name of ${RELATIVE}` }],
    });
  });

  test("does not let them create, delete or share", async () => {
    const { guest } = await tripSharedWith(RELATIVE);
    expect(await (await guest("GET", "/api/me")).json()).toMatchObject({ canCreateTrips: false });
    expect(await statusOf(guest("POST", "/api/trips", newTrip(OTHER_TRIP)))).toBe(403);
    expect(await statusOf(guest("DELETE", `/api/trips/${TRIP}`))).toBe(403);
    expect(await statusOf(guest("POST", `/api/trips/${TRIP}/people`, { email: FRIEND }))).toBe(403);
    expect(await statusOf(guest("GET", "/api/invites"))).toBe(403);
  });

  test("shows who has joined", async () => {
    const { owner } = await tripSharedWith(RELATIVE);
    const response = await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
    expect(await response.json()).toMatchObject({
      owner: { email: OWNER },
      people: [
        { email: RELATIVE, name: `Name of ${RELATIVE}`, joined: true },
        { email: FRIEND, name: null, joined: false },
      ],
    });
  });

  test("doesn't reveal that an address already uses the app until they accept the trip", async () => {
    const { owner, friend } = await invitedFriend();
    await friend("GET", "/api/trips");
    const added = await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
    const [person] = (await added.json()).people;
    expect(person).toMatchObject({ email: FRIEND, name: null, joined: false });
    await friend("GET", "/api/trips");
    const looked = await (await owner("GET", `/api/trips/${TRIP}/people`)).json();
    expect(looked.people).toMatchObject([{ name: null, joined: false }]);
    await acceptAll(friend);
    const { people } = await (await owner("GET", `/api/trips/${TRIP}/people`)).json();
    expect(people).toMatchObject([{ name: `Name of ${FRIEND}`, joined: true }]);
  });

  test("hides people who haven't joined from everyone but the trip's owner", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
    const { people } = await (await guest("GET", `/api/trips/${TRIP}/people`)).json();
    expect(people).toMatchObject([{ email: RELATIVE }]);
  });

  test("stops a removed person at once, even while signed in", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    const { people } = await (await owner("GET", `/api/trips/${TRIP}/people`)).json();
    await owner("DELETE", `/api/trips/${TRIP}/people/${people[0].id}`);
    expect(await statusOf(guest("GET", "/api/trips"))).toBe(403);
    const again = await server.returnFromGoogle({ email: RELATIVE });
    expect(again.headers.get("location")).toContain("error=not_invited");
  });

  test("shows who is asking and the dates, and nothing else, until the trip is accepted", async () => {
    const owner = await ownerWithTrip();
    await owner("POST", `/api/trips/${TRIP}/people`, { email: RELATIVE });
    const guest = await server.signIn(RELATIVE);
    const { trips, invitations } = await (await guest("GET", "/api/trips")).json();
    expect(trips).toEqual([]);
    expect(invitations).toEqual([
      { id: invitations[0].id, from: `Name of ${OWNER}`, dates: plan.dates },
    ]);
    const change = { plan, planVersion: PLAN_VERSION, baseRevision: 1 };
    expect(await statusOf(guest("PUT", `/api/trips/${TRIP}`, change))).toBe(404);
    expect(await statusOf(guest("GET", `/api/trips/${TRIP}/people`))).toBe(404);
    const accept = () => guest("POST", `/api/invitations/${invitations[0].id}/accept`);
    expect(await (await accept()).json()).toMatchObject({ id: TRIP, role: "editor", plan });
    expect(await statusOf(accept())).toBe(200);
    expect(await invitationsFor(guest)).toEqual([]);
  });

  test("only lets the invited person accept or turn down an invitation", async () => {
    const { owner, friend } = await invitedFriend();
    const added = await owner("POST", `/api/trips/${TRIP}/people`, { email: RELATIVE });
    const [{ id }] = (await added.json()).people;
    for (const person of [owner, friend]) {
      expect(await statusOf(person("POST", `/api/invitations/${id}/accept`))).toBe(404);
      await person("DELETE", `/api/invitations/${id}`);
    }
    const guest = await server.signIn(RELATIVE);
    expect(await invitationsFor(guest)).toHaveLength(1);
    expect(await statusOf(guest("DELETE", `/api/invitations/${id}`))).toBe(204);
    expect(await statusOf(guest("GET", "/api/trips"))).toBe(403);
    const { people } = await (await owner("GET", `/api/trips/${TRIP}/people`)).json();
    expect(people).toEqual([]);
  });

  test("ends an unused invitation after 14 days, until the person is added again", async () => {
    vi.useFakeTimers({ now: Date.parse("2030-01-01T12:00:00Z"), toFake: ["Date"] });
    const { owner, friend } = await invitedFriend();
    const invite = () => owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
    await invite();
    await server.db.update(tripShare).set({ createdAt: new Date() });
    const [{ id }] = await invitationsFor(friend);
    vi.setSystemTime(Date.parse("2030-01-15T12:00:01Z"));
    expect(await invitationsFor(friend)).toEqual([]);
    expect(await statusOf(friend("POST", `/api/invitations/${id}/accept`))).toBe(404);
    const { people } = await (await owner("GET", `/api/trips/${TRIP}/people`)).json();
    expect(people).toMatchObject([
      { joined: false, inviteEnded: true, inviteEndsAt: "2030-01-15T12:00:00.000Z" },
    ]);
    await invite();
    expect(await invitationsFor(friend)).toHaveLength(1);
  });

  test("refuses someone whose only invitation has ended, but not someone who joined", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
    await server.db.update(tripShare).set({ createdAt: new Date("2020-01-01T00:00:00Z") });
    expect(await statusOf(guest("GET", "/api/trips"))).toBe(200);
    const late = await server.returnFromGoogle({ email: FRIEND });
    expect(late.headers.get("location")).toContain("error=not_invited");
  });

  test("lets a guest leave without touching the trip", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    expect(await statusOf(guest("DELETE", `/api/trips/${TRIP}/people/me`))).toBe(204);
    expect(await statusOf(guest("GET", "/api/trips"))).toBe(403);
    expect((await (await owner("GET", "/api/trips")).json()).trips).toHaveLength(1);
    expect(await statusOf(owner("DELETE", `/api/trips/${TRIP}/people/me`))).toBe(204);
    expect((await (await owner("GET", "/api/trips")).json()).trips).toHaveLength(1);
  });

  test("allows 20 people on a trip", async () => {
    const owner = await ownerWithTrip();
    const invite = (i: number) =>
      statusOf(owner("POST", `/api/trips/${TRIP}/people`, { email: `person${i}@example.com` }));
    for (let i = 0; i < 20; i += 1) expect(await invite(i)).toBe(201);
    expect(await invite(20)).toBe(409);
    expect(await invite(0)).toBe(201);
  });
});

describe("other families", () => {
  test("can create and share their own trips", async () => {
    const { friend } = await invitedFriend();
    expect(await statusOf(friend("POST", "/api/trips", newTrip(OTHER_TRIP)))).toBe(201);
    const share = friend("POST", `/api/trips/${OTHER_TRIP}/people`, { email: RELATIVE });
    expect(await statusOf(share)).toBe(201);
    const guest = await server.signIn(RELATIVE);
    await acceptAll(guest);
    const { trips } = await (await guest("GET", "/api/trips")).json();
    expect(trips).toMatchObject([{ id: OTHER_TRIP }]);
  });

  test("can't reach each other's trips, and neither can the app's owner", async () => {
    const { owner, friend } = await invitedFriend();
    await friend("POST", "/api/trips", newTrip(OTHER_TRIP));
    const change = { plan, planVersion: PLAN_VERSION, baseRevision: 1 };
    for (const [person, id] of [
      [friend, TRIP],
      [owner, OTHER_TRIP],
    ] as const) {
      expect((await (await person("GET", "/api/trips")).json()).trips).toHaveLength(1);
      expect(await statusOf(person("PUT", `/api/trips/${id}`, change))).toBe(404);
      expect(await statusOf(person("DELETE", `/api/trips/${id}`))).toBe(404);
      expect(await statusOf(person("GET", `/api/trips/${id}/people`))).toBe(404);
      const invite = person("POST", `/api/trips/${id}/people`, { email: RELATIVE });
      expect(await statusOf(invite)).toBe(404);
      expect(await statusOf(person("POST", "/api/trips", newTrip(id)))).toBe(409);
    }
  });

  test("can't invite anyone to the app", async () => {
    const { friend } = await invitedFriend();
    expect(await statusOf(friend("GET", "/api/invites"))).toBe(403);
    expect(await statusOf(friend("POST", "/api/invites", { email: RELATIVE }))).toBe(403);
  });

  test("lose all access when removed, and the trips they created are deleted", async () => {
    const { owner, friend } = await invitedFriend();
    await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
    await friend("POST", "/api/trips", newTrip(OTHER_TRIP));
    await friend("POST", `/api/trips/${OTHER_TRIP}/people`, { email: RELATIVE });
    const { invites } = await (await owner("GET", "/api/invites")).json();
    expect(invites).toMatchObject([{ email: FRIEND, joined: true }]);
    expect(await statusOf(owner("DELETE", `/api/invites/${invites[0].id}`))).toBe(204);
    const refused = await friend("GET", "/api/trips");
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "access-removed" });
    const again = await server.returnFromGoogle({ email: FRIEND });
    expect(again.headers.get("location")).toContain("error=not_invited");
    expect((await server.db.select().from(trip)).map(({ id }) => id)).toEqual([TRIP]);
    expect(await server.db.select().from(tripShare)).toEqual([]);
  });
});

test("a removed person stays out when another family shares a trip, until invited again", async () => {
  const { owner, friend } = await invitedFriend();
  const { invites } = await (await owner("GET", "/api/invites")).json();
  await owner("DELETE", `/api/invites/${invites[0].id}`);
  expect((await (await owner("GET", "/api/invites")).json()).invites).toEqual([]);
  await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
  expect(await statusOf(friend("GET", "/api/trips"))).toBe(403);
  const again = await server.returnFromGoogle({ email: FRIEND });
  expect(again.headers.get("location")).toContain("error=not_invited");
  await owner("POST", "/api/invites", { email: FRIEND });
  expect(await statusOf(friend("GET", "/api/trips"))).toBe(200);
});

test("a removed person can still delete their account, and stays removed", async () => {
  const { owner, friend } = await invitedFriend();
  await friend("POST", "/api/trips", newTrip(OTHER_TRIP));
  const { invites } = await (await owner("GET", "/api/invites")).json();
  await owner("DELETE", `/api/invites/${invites[0].id}`);
  expect(await statusOf(friend("DELETE", "/api/me"))).toBe(204);
  expect((await server.db.select().from(trip)).map(({ id }) => id)).toEqual([TRIP]);
  const again = await server.returnFromGoogle({ email: FRIEND });
  expect(again.headers.get("location")).toContain("error=not_invited");
});

test("deleting an account removes the person, their trips and their invites", async () => {
  const { owner, friend } = await invitedFriend();
  await friend("POST", "/api/trips", newTrip(OTHER_TRIP));
  await owner("POST", `/api/trips/${TRIP}/people`, { email: FRIEND });
  expect(await statusOf(friend("DELETE", "/api/me"))).toBe(204);
  expect(await statusOf(friend("GET", "/api/me"))).toBe(401);
  expect(await server.db.select().from(user).where(eq(user.email, FRIEND))).toEqual([]);
  expect((await server.db.select().from(trip)).map(({ id }) => id)).toEqual([TRIP]);
  const { people } = await (await owner("GET", `/api/trips/${TRIP}/people`)).json();
  expect(people).toEqual([]);
  expect((await (await owner("GET", "/api/invites")).json()).invites).toEqual([]);
});

test("one person's flood of requests is refused for a minute, and nobody else's", async () => {
  const { owner, friend } = await invitedFriend();
  await friend("GET", "/api/me");
  await server.db
    .update(requestCount)
    .set({ count: REQUESTS_PER_MINUTE - 1, startedAt: new Date() })
    .where(
      inArray(
        requestCount.userId,
        server.db.select({ id: user.id }).from(user).where(eq(user.email, FRIEND)),
      ),
    );
  expect(await statusOf(friend("GET", "/api/me"))).toBe(200);
  expect(await statusOf(friend("GET", "/api/me"))).toBe(429);
  expect(await statusOf(friend("POST", "/api/trips", newTrip(OTHER_TRIP)))).toBe(429);
  expect(await statusOf(owner("GET", "/api/me"))).toBe(200);
  await server.db.update(requestCount).set({ startedAt: new Date(Date.now() - 60_000) });
  expect(await statusOf(friend("GET", "/api/me"))).toBe(200);
  expect(await statusOf(friend("GET", "/api/me"))).toBe(200);
});

test("a database failure tells the visitor and the logs nothing about the trip", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  const owner = await ownerWithTrip();
  await server.db.execute("alter table trip rename column plan to plan_gone");
  const response = await owner("PUT", `/api/trips/${TRIP}`, {
    plan: planFor(77),
    planVersion: PLAN_VERSION,
    baseRevision: 1,
  });
  await server.db.execute("alter table trip rename column plan_gone to plan");
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "server-error" });
  expect(logged.mock.calls).toHaveLength(1);
  expect(logged.mock.calls.flat().join()).not.toContain("77");
});

describe("favourite rides", () => {
  const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
  const FROZEN = "630e2675-f9fc-4984-ba83-03daf5fc89ed";
  const favouritesOf = async (person: Visitor) =>
    (await (await person("GET", "/api/favourites")).json()).rideIds;

  test("belong to one person, even on a shared trip", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    expect(await statusOf(owner("PUT", `/api/favourites/${DUMBO}`))).toBe(204);
    expect(await statusOf(owner("PUT", `/api/favourites/${DUMBO}`))).toBe(204);
    expect(await statusOf(guest("PUT", `/api/favourites/${FROZEN}`))).toBe(204);
    expect(await statusOf(guest("DELETE", `/api/favourites/${DUMBO}`))).toBe(204);
    expect(await favouritesOf(owner)).toEqual([DUMBO]);
    expect(await favouritesOf(guest)).toEqual([FROZEN]);
    expect(await statusOf(guest("DELETE", `/api/favourites/${FROZEN}`))).toBe(204);
    expect(await favouritesOf(guest)).toEqual([]);
  });

  test("need someone signed in and a real ride id", async () => {
    expect(await statusOf(server.visitor("GET", "/api/favourites"))).toBe(401);
    expect(await statusOf(server.visitor("PUT", `/api/favourites/${DUMBO}`))).toBe(401);
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("PUT", "/api/favourites/dumbo"))).toBe(404);
  });

  test("stop at 200, and go when the account does", async () => {
    const owner = await server.signIn(OWNER);
    const [person] = await server.db.select().from(user);
    if (!person) throw new Error("The owner should be saved");
    await server.db
      .insert(favouriteRide)
      .values(Array.from({ length: 200 }, () => ({ userId: person.id, rideId: randomUUID() })));
    expect(await statusOf(owner("PUT", `/api/favourites/${DUMBO}`))).toBe(409);
    await owner("DELETE", "/api/me");
    expect(await server.db.select().from(favouriteRide)).toEqual([]);
  });
});

describe("a person's day", () => {
  const id = randomUUID();
  const ride = {
    day: "2030-01-05",
    at: "2030-01-05T14:40:00.000Z",
    kind: "ride",
    status: "done",
    placeId: "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9",
    name: "Dumbo",
    source: "suggestion",
  };
  const dayOf = async (person: Visitor) =>
    (await (await person("GET", "/api/day-entries")).json()).entries;

  test("is saved, changed and removed, and nobody else on the trip sees it", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    expect(await statusOf(owner("PUT", `/api/day-entries/${id}`, ride))).toBe(204);
    expect(await dayOf(owner)).toEqual([{ id, ...ride }]);
    const untimed = { ...ride, at: null, status: "planned" };
    expect(await statusOf(owner("PUT", `/api/day-entries/${id}`, untimed))).toBe(204);
    expect(await dayOf(owner)).toEqual([{ id, ...untimed }]);
    expect(await statusOf(guest("DELETE", `/api/day-entries/${id}`))).toBe(204);
    expect(await statusOf(guest("PUT", `/api/day-entries/${id}`, ride))).toBe(204);
    expect(await dayOf(owner)).toEqual([{ id, ...untimed }]);
    expect(await dayOf(guest)).toEqual([{ id, ...ride }]);
    expect(await statusOf(owner("DELETE", `/api/day-entries/${id}`))).toBe(204);
    expect(await dayOf(owner)).toEqual([]);
  });

  test("needs someone signed in and a well-formed entry", async () => {
    expect(await statusOf(server.visitor("GET", "/api/day-entries"))).toBe(401);
    expect(await statusOf(server.visitor("PUT", `/api/day-entries/${id}`, ride))).toBe(401);
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("PUT", "/api/day-entries/dumbo", ride))).toBe(404);
    const wrong = { ...ride, status: "maybe" };
    expect(await statusOf(owner("PUT", `/api/day-entries/${id}`, wrong))).toBe(400);
  });

  test("stops at 2,000 entries, still takes changes, and goes when the account does", async () => {
    const owner = await server.signIn(OWNER);
    const [person] = await server.db.select().from(user);
    if (!person) throw new Error("The owner should be saved");
    const others = Array.from({ length: 1999 }, () => ({ ...ride, id: randomUUID() }));
    await server.db.insert(dayEntry).values(
      [{ ...ride, id }, ...others].map((entry) => ({
        ...entry,
        at: new Date(entry.at),
        userId: person.id,
      })),
    );
    expect(await statusOf(owner("PUT", `/api/day-entries/${randomUUID()}`, ride))).toBe(409);
    expect(await statusOf(owner("PUT", `/api/day-entries/${id}`, ride))).toBe(204);
    await owner("DELETE", "/api/me");
    expect(await server.db.select().from(dayEntry)).toEqual([]);
  });
});

describe("what someone said about their day", () => {
  const day = "2030-01-05";
  const path = `/api/day-marks/${day}`;
  const mark = { day, kind: "next-stop", ref: "an-entry" };
  const marksOf = async (person: Visitor) =>
    (await (await person("GET", "/api/day-marks")).json()).marks;

  test("is saved, changed and removed, and nobody else sees it", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    expect(await statusOf(owner("PUT", path, mark))).toBe(204);
    expect(await statusOf(owner("PUT", path, { ...mark, ref: "another" }))).toBe(204);
    expect(await marksOf(owner)).toEqual([{ id: day, ...mark, ref: "another" }]);
    expect(await marksOf(guest)).toEqual([]);
    expect(await statusOf(guest("DELETE", path))).toBe(204);
    expect(await marksOf(owner)).toHaveLength(1);
    expect(await statusOf(owner("DELETE", path))).toBe(204);
    expect(await marksOf(owner)).toEqual([]);
  });

  test("needs someone signed in and a well-formed mark, and goes with the account", async () => {
    expect(await statusOf(server.visitor("GET", "/api/day-marks"))).toBe(401);
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("PUT", path, { ...mark, kind: "maybe" }))).toBe(400);
    expect(await statusOf(owner("PUT", path, mark))).toBe(204);
    await owner("DELETE", "/api/me");
    expect(await server.db.select().from(dayMark)).toEqual([]);
  });
});

describe("the ride wish list", () => {
  const trip = randomUUID();
  const ride = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
  const path = `/api/wishes/${trip}/${ride}`;
  const wish = { name: "Dumbo", day: "2030-01-05" };
  const wishesOf = async (person: Visitor) =>
    (await (await person("GET", "/api/wishes")).json()).wishes;

  test("is saved, moved to another day and removed, and nobody else sees it", async () => {
    const { owner, guest } = await tripSharedWith(RELATIVE);
    expect(await statusOf(owner("PUT", path, wish))).toBe(204);
    expect(await statusOf(owner("PUT", path, { ...wish, day: null }))).toBe(204);
    expect(await statusOf(guest("DELETE", path))).toBe(204);
    expect(await wishesOf(owner)).toEqual([{ tripId: trip, rideId: ride, ...wish, day: null }]);
    expect(await wishesOf(guest)).toEqual([]);
    expect(await statusOf(owner("DELETE", path))).toBe(204);
    expect(await wishesOf(owner)).toEqual([]);
  });

  test("needs someone signed in and a well-formed wish", async () => {
    expect(await statusOf(server.visitor("GET", "/api/wishes"))).toBe(401);
    expect(await statusOf(server.visitor("PUT", path, wish))).toBe(401);
    const owner = await server.signIn(OWNER);
    expect(await statusOf(owner("PUT", `/api/wishes/${trip}/dumbo`, wish))).toBe(404);
    expect(await statusOf(owner("PUT", path, { ...wish, day: "soon" }))).toBe(400);
  });

  test("stops at 1,000 wishes, still takes changes, and goes when the account does", async () => {
    const owner = await server.signIn(OWNER);
    const [person] = await server.db.select().from(user);
    if (!person) throw new Error("The owner should be saved");
    const rideIds = [ride, ...Array.from({ length: 999 }, () => randomUUID())];
    await server.db
      .insert(rideWish)
      .values(rideIds.map((rideId) => ({ ...wish, rideId, tripId: trip, userId: person.id })));
    expect(await statusOf(owner("PUT", `/api/wishes/${trip}/${randomUUID()}`, wish))).toBe(409);
    expect(await statusOf(owner("PUT", path, wish))).toBe(204);
    await owner("DELETE", "/api/me");
    expect(await server.db.select().from(rideWish)).toEqual([]);
  });
});
