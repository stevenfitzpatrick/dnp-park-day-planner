import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, lt, notExists } from "drizzle-orm";
import { findInvitation } from "./access.ts";
import type { Config } from "./config.ts";
import type { Database } from "./db/database.ts";
import * as schema from "./db/schema.ts";

const DAY = 60 * 60 * 24;

const UNFINISHED_AFTER_MS = 60_000;

const withoutGoogleTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

export const createAuth = (db: Database, config: Config) =>
  betterAuth({
    appName: "Park Day Planner",
    baseURL: config.appUrl,
    secret: config.secret,
    trustedOrigins: [config.appUrl],
    database: drizzleAdapter(db, { provider: "pg", schema }),
    socialProviders: {
      google: { ...config.google, prompt: "select_account", disableIdTokenSignIn: true },
    },
    session: { expiresIn: 90 * DAY, updateAge: DAY, cookieCache: { enabled: false } },
    account: {
      updateAccountOnSignIn: false,
      accountLinking: { enabled: false, disableImplicitLinking: true },
    },
    rateLimit: { enabled: true, storage: "database" },
    user: {
      validateUserInfo: async ({ user }) => {
        const allowed =
          user.emailVerified === true &&
          user.email !== undefined &&
          (await findInvitation(db, config.ownerEmail, user.email.toLowerCase()));
        return allowed ? undefined : { error: "not_invited" };
      },
    },
    databaseHooks: {
      user: { create: { before: async (user) => ({ data: { ...user, image: null } }) } },
      account: {
        create: { before: async (account) => ({ data: { ...account, ...withoutGoogleTokens } }) },
      },
    },
    advanced: { disableOriginCheck: false },
    onAPIError: { throw: true, errorURL: `${config.appUrl}/sign-in` },
    telemetry: { enabled: false },
    logger: { log: (level, message) => console[level === "error" ? "error" : "log"](message) },
  });

export async function deleteUnfinishedSignUps(db: Database) {
  const { user, account } = schema;
  await db
    .delete(user)
    .where(
      and(
        lt(user.createdAt, new Date(Date.now() - UNFINISHED_AFTER_MS)),
        notExists(db.select({ id: account.id }).from(account).where(eq(account.userId, user.id))),
      ),
    );
}

export type Auth = ReturnType<typeof createAuth>;
