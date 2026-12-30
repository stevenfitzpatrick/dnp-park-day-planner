import { planSchema } from "@planner/trip";
import { and, asc, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { type Access, isOpenInvite } from "../access.ts";
import type { Database } from "../db/database.ts";
import { trip, tripShare, user } from "../db/schema.ts";
import { type AppEnv, readId, refuse } from "../http.ts";
import { openTrip } from "./trips.ts";

export async function findInvitations(db: Database, { email }: Access) {
  const rows = await db
    .select({ id: tripShare.id, from: user.name, plan: trip.plan })
    .from(tripShare)
    .innerJoin(trip, eq(trip.id, tripShare.tripId))
    .innerJoin(user, eq(user.id, trip.ownerId))
    .where(and(eq(tripShare.email, email), isNull(tripShare.joinedAt), isOpenInvite()))
    .orderBy(asc(tripShare.createdAt));
  return rows.map(({ plan, ...invitation }) => ({
    ...invitation,
    dates: planSchema.parse(plan).dates,
  }));
}

export const invitationRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .post("/:id/accept", async (c) => {
      const access = c.get("access");
      const [accepted] = await db
        .update(tripShare)
        .set({ joinedAt: sql`coalesce(${tripShare.joinedAt}, now())` })
        .where(
          and(
            eq(tripShare.id, readId(c.req.param("id"))),
            eq(tripShare.email, access.email),
            or(isNotNull(tripShare.joinedAt), isOpenInvite()),
          ),
        )
        .returning({ tripId: tripShare.tripId });
      if (!accepted) throw refuse(404, "not-found");
      return c.json(await openTrip(db, access, accepted.tripId));
    })
    .delete("/:id", async (c) => {
      await db
        .delete(tripShare)
        .where(
          and(
            eq(tripShare.id, readId(c.req.param("id"))),
            eq(tripShare.email, c.get("access").email),
            isNull(tripShare.joinedAt),
          ),
        );
      return c.body(null, 204);
    });
