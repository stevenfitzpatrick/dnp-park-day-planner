import { type DayEntry, dayEntrySchema } from "@planner/trip";
import { and, asc, count, eq, ne } from "drizzle-orm";
import { Hono } from "hono";
import type { Database } from "../db/database.ts";
import { dayEntry } from "../db/schema.ts";
import { type AppEnv, readBody, readId, refuse } from "../http.ts";

const ENTRIES_PER_PERSON = 2000;

const contentSchema = dayEntrySchema.omit({ id: true });

async function findDayEntries(db: Database, userId: string): Promise<DayEntry[]> {
  const rows = await db
    .select()
    .from(dayEntry)
    .where(eq(dayEntry.userId, userId))
    .orderBy(asc(dayEntry.day), asc(dayEntry.at), asc(dayEntry.createdAt));
  return rows.map(({ at, ...row }) =>
    dayEntrySchema.parse({ ...row, at: at?.toISOString() ?? null }),
  );
}

export const dayEntryRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .get("/", async (c) => c.json({ entries: await findDayEntries(db, c.get("access").userId) }))
    .put("/:id", async (c) => {
      const { userId } = c.get("access");
      const id = readId(c.req.param("id"));
      const { at, ...content } = await readBody(c, contentSchema);
      const values = { ...content, at: at === null ? null : new Date(at) };
      const [others] = await db
        .select({ total: count() })
        .from(dayEntry)
        .where(and(eq(dayEntry.userId, userId), ne(dayEntry.id, id)));
      if (others && others.total >= ENTRIES_PER_PERSON) throw refuse(409, "too-many-entries");
      await db
        .insert(dayEntry)
        .values({ userId, id, ...values })
        .onConflictDoUpdate({ target: [dayEntry.userId, dayEntry.id], set: values });
      return c.body(null, 204);
    })
    .delete("/:id", async (c) => {
      const id = readId(c.req.param("id"));
      await db
        .delete(dayEntry)
        .where(and(eq(dayEntry.userId, c.get("access").userId), eq(dayEntry.id, id)));
      return c.body(null, 204);
    });
