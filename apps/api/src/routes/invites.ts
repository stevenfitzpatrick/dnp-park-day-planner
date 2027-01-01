import { asc, eq, inArray, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { emailSchema } from "../config.ts";
import type { Database } from "../db/database.ts";
import { appInvite, trip, tripShare, user } from "../db/schema.ts";
import { type AppEnv, readBody, readId, refuse } from "../http.ts";

const inviteSchema = z.object({ email: emailSchema });

async function findInvites(db: Database) {
  const rows = await db
    .select({ id: appInvite.id, email: appInvite.email, name: user.name })
    .from(appInvite)
    .leftJoin(user, eq(user.email, appInvite.email))
    .where(isNull(appInvite.removedAt))
    .orderBy(asc(appInvite.createdAt));
  return { invites: rows.map((row) => ({ ...row, joined: row.name !== null })) };
}

export const inviteRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .use(async (c, next) => {
      if (!c.get("access").isAppOwner) throw refuse(403, "app-owner-only");
      await next();
    })
    .get("/", async (c) => c.json(await findInvites(db)))
    .post("/", async (c) => {
      const { email } = await readBody(c, inviteSchema);
      if (email === c.get("access").email) throw refuse(409, "already-yours");
      await db
        .insert(appInvite)
        .values({ email })
        .onConflictDoUpdate({
          target: appInvite.email,
          set: { removedAt: null },
        });
      return c.json(await findInvites(db), 201);
    })
    .delete("/:id", async (c) => {
      const id = readId(c.req.param("id"));
      const [removed] = await db
        .update(appInvite)
        .set({ removedAt: new Date() })
        .where(eq(appInvite.id, id))
        .returning({ email: appInvite.email });
      if (!removed) return c.body(null, 204);
      const removedPerson = db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, removed.email));
      await db.delete(trip).where(inArray(trip.ownerId, removedPerson));
      await db.delete(tripShare).where(eq(tripShare.email, removed.email));
      return c.body(null, 204);
    });
