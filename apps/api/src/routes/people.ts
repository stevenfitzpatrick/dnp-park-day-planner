import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { inviteEndsAt } from "../access.ts";
import { emailSchema } from "../config.ts";
import type { Database } from "../db/database.ts";
import { trip, tripShare, user } from "../db/schema.ts";
import { type AppEnv, readBody, readId, refuse } from "../http.ts";
import { openOwnTrip, openTrip } from "./trips.ts";

const PEOPLE_PER_TRIP = 20;

const inviteSchema = z.object({ email: emailSchema });

async function findPeople(db: Database, tripId: string, role: "owner" | "editor") {
  const owners = await db
    .select({ name: user.name, email: user.email })
    .from(trip)
    .innerJoin(user, eq(user.id, trip.ownerId))
    .where(eq(trip.id, tripId));
  const shares = await db
    .select({
      id: tripShare.id,
      email: tripShare.email,
      name: user.name,
      joinedAt: tripShare.joinedAt,
      invitedAt: tripShare.createdAt,
    })
    .from(tripShare)
    .leftJoin(user, and(eq(user.email, tripShare.email), isNotNull(tripShare.joinedAt)))
    .where(eq(tripShare.tripId, tripId))
    .orderBy(asc(tripShare.createdAt));
  const people = shares.map(({ joinedAt, invitedAt, ...share }) => ({
    ...share,
    joined: joinedAt !== null,
    inviteEndsAt: joinedAt === null ? inviteEndsAt(invitedAt).toISOString() : null,
    inviteEnded: joinedAt === null && inviteEndsAt(invitedAt).getTime() <= Date.now(),
  }));
  return {
    owner: owners[0] ?? null,
    people: role === "owner" ? people : people.filter(({ joined }) => joined),
  };
}

export const peopleRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .get("/:id/people", async (c) => {
      const { id, role } = await openTrip(db, c.get("access"), readId(c.req.param("id")));
      return c.json(await findPeople(db, id, role));
    })
    .post("/:id/people", async (c) => {
      const access = c.get("access");
      const { id } = await openOwnTrip(db, access, readId(c.req.param("id")));
      const { email } = await readBody(c, inviteSchema);
      if (email === access.email) throw refuse(409, "already-yours");
      const { people } = await findPeople(db, id, "owner");
      const isNew = people.every((person) => person.email !== email);
      if (isNew && people.length >= PEOPLE_PER_TRIP) throw refuse(409, "too-many-people");
      await db
        .insert(tripShare)
        .values({ tripId: id, email })
        .onConflictDoUpdate({
          target: [tripShare.tripId, tripShare.email],
          set: { createdAt: new Date() },
          setWhere: isNull(tripShare.joinedAt),
        });
      return c.json(await findPeople(db, id, "owner"), 201);
    })
    .delete("/:id/people/me", async (c) => {
      const access = c.get("access");
      const { id } = await openTrip(db, access, readId(c.req.param("id")));
      await db
        .delete(tripShare)
        .where(and(eq(tripShare.tripId, id), eq(tripShare.email, access.email)));
      return c.body(null, 204);
    })
    .delete("/:id/people/:shareId", async (c) => {
      const { id } = await openOwnTrip(db, c.get("access"), readId(c.req.param("id")));
      const shareId = readId(c.req.param("shareId"));
      await db.delete(tripShare).where(and(eq(tripShare.id, shareId), eq(tripShare.tripId, id)));
      return c.body(null, 204);
    });
