import { PGlite } from "@electric-sql/pglite";
import type { Plan } from "@planner/trip";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { vi } from "vitest";
import { createApp } from "../app.ts";
import * as schema from "../db/schema.ts";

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
    favouriteIds: [],
    dislikedIds: [],
    excludedIds: [],
    maxWaitMinutes: 30,
    tired: false,
    avoidThrills: false,
    avoidOutdoors: false,
  },
};

type GoogleProfile = { email: string; verified?: boolean };
type Send = (method: string, path: string, body?: unknown) => Promise<Response>;

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

function answerAsGoogle({ email, verified = true }: GoogleProfile) {
  const seconds = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://accounts.google.com",
    aud: "client-id",
    sub: `google-${email}`,
    email,
    email_verified: verified,
    name: `Name of ${email}`,
    picture: "https://pictures.example/face.png",
    iat: seconds,
    exp: seconds + 3600,
  };
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = new Request(input).url;
    if (url !== "https://oauth2.googleapis.com/token") throw new Error(`Unexpected call: ${url}`);
    return Response.json({
      access_token: "google-access-token",
      refresh_token: "google-refresh-token",
      expires_in: 3600,
      token_type: "Bearer",
      id_token: `${encode({ alg: "RS256", kid: "key" })}.${encode(claims)}.signature`,
    });
  });
}

const cookiesFrom = (response: Response) =>
  response.headers.getSetCookie().map((cookie) => cookie.split(";")[0] ?? "");

export async function startServer() {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: new URL("../../migrations", import.meta.url).pathname });
  const app = createApp(db, {
    databaseUrl: "postgresql://unused.example/db",
    secret: "a-made-up-secret-used-only-in-tests",
    google: { clientId: "client-id", clientSecret: "client-secret" },
    ownerEmail: OWNER,
    appUrl: APP_URL,
  });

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
