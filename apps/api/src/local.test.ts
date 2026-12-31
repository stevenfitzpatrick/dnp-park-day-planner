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

const start = (overrides = {}) =>
  startLocalApi({
    settings: { ...settings, ...overrides },
    appUrl,
    databaseFolder: join(folder, "database"),
    migrationsFolder: new URL("../migrations", import.meta.url).pathname,
  });

const cookiesFrom = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

test("stays signed in after a restart, using only the database in the folder", async () => {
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

test("says sign-in is off, and names the gap, when the settings file is incomplete", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const api = await start({ GOOGLE_CLIENT_ID: "" });
  expect((await api.answer(new Request(`${appUrl}/api/me`))).status).toBe(503);
  expect(log).toHaveBeenCalledWith(
    "Sign-in is off.",
    "Missing or invalid settings: GOOGLE_CLIENT_ID",
  );
  await api.close();
});
