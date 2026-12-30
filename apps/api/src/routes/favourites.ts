import { and, asc, count, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { Database } from "../db/database.ts";
import { favouriteRide } from "../db/schema.ts";
import { type AppEnv, readId, refuse } from "../http.ts";

const FAVOURITES_PER_PERSON = 200;

export const favouriteRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .get("/", async (c) => {
      const rows = await db
        .select({ rideId: favouriteRide.rideId })
        .from(favouriteRide)
        .where(eq(favouriteRide.userId, c.get("access").userId))
        .orderBy(asc(favouriteRide.createdAt), asc(favouriteRide.rideId));
      return c.json({ rideIds: rows.map(({ rideId }) => rideId) });
    })
    .put("/:rideId", async (c) => {
      const { userId } = c.get("access");
      const rideId = readId(c.req.param("rideId"));
      const [saved] = await db
        .select({ total: count() })
        .from(favouriteRide)
        .where(eq(favouriteRide.userId, userId));
      if (saved && saved.total >= FAVOURITES_PER_PERSON) throw refuse(409, "too-many-favourites");
      await db.insert(favouriteRide).values({ userId, rideId }).onConflictDoNothing();
      return c.body(null, 204);
    })
    .delete("/:rideId", async (c) => {
      const rideId = readId(c.req.param("rideId"));
      await db
        .delete(favouriteRide)
        .where(
          and(eq(favouriteRide.userId, c.get("access").userId), eq(favouriteRide.rideId, rideId)),
        );
      return c.body(null, 204);
    });
