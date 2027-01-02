import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const moment = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => moment("created_at").notNull().defaultNow();
const updatedAt = () => moment("updated_at").notNull().defaultNow();

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: userId(),
    expiresAt: moment("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("session_user_id").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: moment("access_token_expires_at"),
    refreshTokenExpiresAt: moment("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("account_user_id").on(table.userId),
    unique("account_provider_account").on(table.providerId, table.accountId),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: moment("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verification_identifier").on(table.identifier)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const requestCount = pgTable("request_count", {
  userId: userId().primaryKey(),
  count: integer("count").notNull(),
  startedAt: moment("started_at").notNull(),
});

export const stardustCount = pgTable("stardust_count", {
  userId: userId().primaryKey(),
  day: date("day", { mode: "string" }).notNull(),
  count: integer("count").notNull(),
});

export const appInvite = pgTable("app_invite", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  removedAt: moment("removed_at"),
  createdAt: createdAt(),
});

export const favouriteRide = pgTable(
  "favourite_ride",
  {
    userId: userId(),
    rideId: uuid("ride_id").notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.rideId] })],
);

export const dayEntry = pgTable(
  "day_entry",
  {
    userId: userId(),
    id: uuid("id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    at: moment("at"),
    kind: text("kind").notNull(),
    status: text("status").notNull(),
    placeId: text("place_id"),
    name: text("name").notNull(),
    source: text("source"),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.id] })],
);

export const dayMark = pgTable(
  "day_mark",
  {
    userId: userId(),
    /** The day itself for its one next stop, and the booking for a finished booking. */
    id: text("id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    kind: text("kind").notNull(),
    ref: text("ref").notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.id] })],
);

export const rideWish = pgTable(
  "ride_wish",
  {
    userId: userId(),
    /** Not a reference: a wish can arrive before its trip has been saved. */
    tripId: uuid("trip_id").notNull(),
    rideId: uuid("ride_id").notNull(),
    name: text("name").notNull(),
    day: date("day", { mode: "string" }),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.tripId, table.rideId] })],
);

export const trip = pgTable(
  "trip",
  {
    id: uuid("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    plan: jsonb("plan").notNull(),
    planVersion: integer("plan_version").notNull(),
    revision: integer("revision").notNull().default(1),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("trip_owner_id").on(table.ownerId)],
);

export const tripShare = pgTable(
  "trip_share",
  {
    id: uuid("id").notNull().unique().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trip.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    joinedAt: moment("joined_at"),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.tripId, table.email] }),
    index("trip_share_email").on(table.email),
  ],
);
