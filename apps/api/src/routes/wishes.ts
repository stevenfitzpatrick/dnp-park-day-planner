import { type Wish, wishSchema } from "@planner/trip";
import { and, asc, count, eq, ne, or } from "drizzle-orm";
import { type Context, Hono } from "hono";
import type { Database } from "../db/database.ts";
import { rideWish } from "../db/schema.ts";
import { type AppEnv, readBody, readId, refuse } from "../http.ts";

const WISHES_PER_PERSON = 1000;

const contentSchema = wishSchema.omit({ tripId: true, rideId: true });

async function findWishes(db: Database, userId: string): Promise<Wish[]> {
  const rows = await db
    .select()
    .from(rideWish)
    .where(eq(rideWish.userId, userId))
    .orderBy(asc(rideWish.createdAt), asc(rideWish.rideId));
  return rows.map((row) => wishSchema.parse(row));
}

const readKey = (c: Context<AppEnv, "/:tripId/:rideId">) => ({
  userId: c.get("access").userId,
  tripId: readId(c.req.param("tripId")),
  rideId: readId(c.req.param("rideId")),
});

export const wishRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .get("/", async (c) => c.json({ wishes: await findWishes(db, c.get("access").userId) }))
    .put("/:tripId/:rideId", async (c) => {
      const key = readKey(c);
      const values = await readBody(c, contentSchema);
      const [others] = await db
        .select({ total: count() })
        .from(rideWish)
        .where(
          and(
            eq(rideWish.userId, key.userId),
            or(ne(rideWish.tripId, key.tripId), ne(rideWish.rideId, key.rideId)),
          ),
        );
      if (others && others.total >= WISHES_PER_PERSON) throw refuse(409, "too-many-wishes");
      await db
        .insert(rideWish)
        .values({ ...key, ...values })
        .onConflictDoUpdate({
          target: [rideWish.userId, rideWish.tripId, rideWish.rideId],
          set: values,
        });
      return c.body(null, 204);
    })
    .delete("/:tripId/:rideId", async (c) => {
      const { userId, tripId, rideId } = readKey(c);
      await db
        .delete(rideWish)
        .where(
          and(
            eq(rideWish.userId, userId),
            eq(rideWish.tripId, tripId),
            eq(rideWish.rideId, rideId),
          ),
        );
      return c.body(null, 204);
    });
