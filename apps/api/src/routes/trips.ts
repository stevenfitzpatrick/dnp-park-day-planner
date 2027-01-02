import { PLAN_VERSION, type Plan, planSchema } from "@planner/trip";
import { planToSaveSchema } from "@planner/trip/plan-to-save";
import { and, asc, count, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { type Access, canOpen, isOwner } from "../access.ts";
import type { Database } from "../db/database.ts";
import { trip, user } from "../db/schema.ts";
import { type AppEnv, readBody, readId, refuse } from "../http.ts";
import { findInvitations } from "./invitations.ts";

const TRIPS_PER_PERSON = 20;

const withoutAdultHeights = (plan: Plan): Plan => ({
  ...plan,
  party: plan.party.map((person) =>
    person.kind === "adult" ? { ...person, heightCm: null } : person,
  ),
});

const planFields = {
  plan: planToSaveSchema.transform(withoutAdultHeights),
  planVersion: z.literal(PLAN_VERSION),
};
const newTripSchema = z.object({ id: z.uuid(), ...planFields });
const savedPlanSchema = z.object({ baseRevision: z.number().int().positive(), ...planFields });

export async function findTrips(db: Database, access: Access, id?: string) {
  const rows = await db
    .select({ trip, updatedBy: user.name })
    .from(trip)
    .leftJoin(user, eq(user.id, trip.updatedBy))
    .where(and(canOpen(db, access), id === undefined ? undefined : eq(trip.id, id)))
    .orderBy(asc(trip.createdAt));
  return rows.map(({ trip: row, updatedBy }) => ({
    id: row.id,
    role: isOwner(access, row.ownerId) ? ("owner" as const) : ("editor" as const),
    plan: planSchema.parse(row.plan),
    planVersion: row.planVersion,
    revision: row.revision,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy,
  }));
}

export async function openTrip(db: Database, access: Access, id: string) {
  const [found] = await findTrips(db, access, id);
  if (!found) throw refuse(404, "not-found");
  return found;
}

export async function openOwnTrip(db: Database, access: Access, id: string) {
  const found = await openTrip(db, access, id);
  if (found.role !== "owner") throw refuse(403, "owner-only");
  return found;
}

export const tripRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .get("/", async (c) => {
      const access = c.get("access");
      const [trips, invitations] = await Promise.all([
        findTrips(db, access),
        findInvitations(db, access),
      ]);
      return c.json({ trips, invitations });
    })
    .post("/", async (c) => {
      const access = c.get("access");
      if (!access.canCreateTrips) throw refuse(403, "app-invite-needed");
      const { id, plan, planVersion } = await readBody(c, newTripSchema);
      const [alreadySaved] = await findTrips(db, access, id);
      if (alreadySaved) return c.json(alreadySaved);
      const [owned] = await db
        .select({ total: count() })
        .from(trip)
        .where(eq(trip.ownerId, access.userId));
      if (owned && owned.total >= TRIPS_PER_PERSON) throw refuse(409, "too-many-trips");
      const [created] = await db
        .insert(trip)
        .values({ id, plan, planVersion, ownerId: access.userId, updatedBy: access.userId })
        .onConflictDoNothing()
        .returning({ id: trip.id });
      if (!created) {
        const [savedMeanwhile] = await findTrips(db, access, id);
        if (savedMeanwhile) return c.json(savedMeanwhile);
        throw refuse(409, "id-taken");
      }
      return c.json(await openTrip(db, access, id), 201);
    })
    .put("/:id", async (c) => {
      const access = c.get("access");
      const id = readId(c.req.param("id"));
      const { plan, planVersion, baseRevision } = await readBody(c, savedPlanSchema);
      const [saved] = await db
        .update(trip)
        .set({
          plan,
          planVersion,
          revision: sql`${trip.revision} + 1`,
          updatedBy: access.userId,
          updatedAt: new Date(),
        })
        .where(and(eq(trip.id, id), eq(trip.revision, baseRevision), canOpen(db, access)))
        .returning({ id: trip.id });
      const current = await openTrip(db, access, id);
      return saved ? c.json(current) : c.json({ error: "out-of-date", current }, 409);
    })
    .delete("/:id", async (c) => {
      const { id } = await openOwnTrip(db, c.get("access"), readId(c.req.param("id")));
      await db.delete(trip).where(eq(trip.id, id));
      return c.body(null, 204);
    });
