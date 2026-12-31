import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startLocalApi } from "./local.ts";
import { googleAnswering } from "./test/google.ts";

const appUrl = "http://localhost:5173";
const settings = {
  DATABASE_URL: "postgresql://live-database.example/planner",
  BETTER_AUTH_SECRET: "a-made-up-secret-used-only-in-tests",
  GOOGLE_CLIENT_ID: "client-id",
  GOOGLE_CLIENT_SECRET: "client-secret",
  OWNER_EMAIL: "owner@example.com",
};

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "planner-"));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await rm(folder, { recursive: true });
});

const start = (given: Record<string, string> = settings) =>
  startLocalApi({
    settings: given,
    appUrl,
    databaseFolder: join(folder, "database"),
    migrationsFolder: new URL("../migrations", import.meta.url).pathname,
  });

const cookiesFrom = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

const becomeVisitor = (origin = appUrl) =>
  new Request(`${appUrl}/api/test-visitors`, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ id: "trip-planner", name: "Trip planner" }),
  });

test("a test visitor signs in without any settings and starts again each time", {
  timeout: 30_000,
}, async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { answer, close } = await start({});
  const ask = (method: string, path: string, cookie: string, body?: unknown) =>
    answer(
      new Request(`${appUrl}/api${path}`, {
        method,
        headers: { origin: appUrl, cookie, "content-type": "application/json" },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      }),
    );

  expect((await answer(becomeVisitor("https://elsewhere.example"))).status).toBe(403);
  expect((await ask("GET", "/me", "")).status).toBe(503);

  const first = cookiesFrom(await answer(becomeVisitor()));
  expect(await (await ask("GET", "/me", first)).json()).toEqual({
    email: "trip-planner@visitors.example",
    name: "Trip planner",
    isAppOwner: false,
    canCreateTrips: true,
  });
  const ride = "/favourites/f0d4b531-e291-471b-9527-00410c2bbd65";
  expect((await ask("PUT", ride, first)).status).toBe(204);

  const second = cookiesFrom(await answer(becomeVisitor()));
  expect(await (await ask("GET", "/favourites", second)).json()).toEqual({ rideIds: [] });
  expect((await ask("GET", "/me", first)).status).toBe(503);
  await close();
});

test("stays signed in after a restart, using only the database in the folder", {
  timeout: 30_000,
}, async () => {
  vi.stubGlobal(
    "fetch",
    googleAnswering(() => ({ email: "owner@example.com" })),
  );
  const first = await start();
  const started = await first.answer(
    new Request(`${appUrl}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { origin: appUrl, "content-type": "application/json" },
      body: JSON.stringify({ provider: "google", callbackURL: "/trip" }),
    }),
  );
  const google = new URL((await started.json()).url);
  expect(google.searchParams.get("redirect_uri")).toBe(`${appUrl}/api/auth/callback/google`);
  const returned = await first.answer(
    new Request(
      `${appUrl}/api/auth/callback/google?code=code&state=${google.searchParams.get("state")}`,
      { headers: { cookie: cookiesFrom(started) } },
    ),
  );
  const cookie = cookiesFrom(returned);
  await first.close();

  const second = await start();
  const me = await second.answer(new Request(`${appUrl}/api/me`, { headers: { cookie } }));
  expect(await me.json()).toMatchObject({ email: "owner@example.com" });
  await second.close();
});
