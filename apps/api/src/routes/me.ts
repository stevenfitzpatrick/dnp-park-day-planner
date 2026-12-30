import { and, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import type { Person } from "../access.ts";
import type { Database } from "../db/database.ts";
import { appInvite, tripShare, user } from "../db/schema.ts";
import type { AppEnv } from "../http.ts";

export const meRoutes = () =>
  new Hono<AppEnv>().get("/", (c) => {
    const { email, name, isAppOwner, canCreateTrips } = c.get("access");
    return c.json({ email, name, isAppOwner, canCreateTrips });
  });

export async function deleteAccount(db: Database, person: Person) {
  await db.delete(tripShare).where(eq(tripShare.email, person.email));
  await db
    .delete(appInvite)
    .where(and(eq(appInvite.email, person.email), isNull(appInvite.removedAt)));
  await db.delete(user).where(eq(user.id, person.userId));
}
