import { PGlite } from "@electric-sql/pglite";
import type { Plan } from "@planner/trip";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { vi } from "vitest";
import { createApp } from "../app.ts";
import * as schema from "../db/schema.ts";
import type { Stardust } from "../stardust/stardust.ts";
import { type GoogleProfile, googleAnswering } from "./google.ts";

export const APP_URL = "https://planner.example";
export const OWNER = "owner@example.com";

export const plan: Plan = {
  dates: { first: "2030-06-03", last: "2030-06-05" },
  arrivesAt: null,
  leavesAt: null,
  stay: { hotelId: null, extraMagicTime: null, breakfast: null, ticket: "both-parks" },
  parkByDay: {},
  party: [
    { id: "adult-1", kind: "adult", label: "Adult 1", heightCm: null, ageYears: null },
    { id: "child-1", kind: "child", label: "Child 1", heightCm: 110, ageYears: 5 },
  ],
  bookings: [],
  preferences: {
    dislikedIds: [],
    excludedIds: [],
    maxWaitMinutes: 30,
    tired: false,
    avoidThrills: false,
    avoidOutdoors: false,
  },
};

type Send = (method: string, path: string, body?: unknown) => Promise<Response>;

const answerAsGoogle = (profile: GoogleProfile) =>
  vi.stubGlobal(
    "fetch",
    googleAnswering(() => profile),
  );

export const cookiesFrom = (response: Response) =>
  response.headers.getSetCookie().map((cookie) => cookie.split(";")[0] ?? "");

export async function startServer(stardust: Stardust | null = null) {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: new URL("../../migrations", import.meta.url).pathname });
  const config = {
    databaseUrl: "postgresql://unused.example/db",
    secret: "a-made-up-secret-used-only-in-tests",
    google: { clientId: "client-id", clientSecret: "client-secret" },
    ownerEmail: OWNER,
    appUrl: APP_URL,
    stardust: null,
  };
  const app = createApp(db, config, stardust);

  let visits = 0;
  const sendWith =
    (cookies: string[], address = `203.0.113.${visits++}`): Send =>
    async (method, path, body) =>
      app.request(`${APP_URL}${path}`, {
        method,
        headers: {
          origin: APP_URL,
          "x-forwarded-for": address,
          cookie: cookies.join("; "),
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });

  async function returnFromGoogle(profile: GoogleProfile) {
    const started = await sendWith([])("POST", "/api/auth/sign-in/social", {
      provider: "google",
      callbackURL: "/trip",
    });
    const { url } = await started.json();
    const state = new URL(url).searchParams.get("state");
    answerAsGoogle(profile);
    try {
      return await sendWith(cookiesFrom(started))(
        "GET",
        `/api/auth/callback/google?code=code&state=${state}`,
      );
    } finally {
      vi.unstubAllGlobals();
    }
  }

  return {
    app,
    db,
    visitor: sendWith([]),
    returnFromGoogle,
    signIn: async (email: string) => sendWith(cookiesFrom(await returnFromGoogle({ email }))),
    async empty() {
      visits = 0;
      await db.execute(
        sql`truncate ${schema.user}, ${schema.appInvite}, ${schema.verification}, ${schema.rateLimit} cascade`,
      );
    },
    close: () => client.close(),
  };
}
