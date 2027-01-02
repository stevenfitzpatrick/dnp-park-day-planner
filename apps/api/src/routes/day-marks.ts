import { type DayMark, dayMarkSchema } from "@planner/trip";
import { and, asc, count, eq, ne } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { Database } from "../db/database.ts";
import { dayMark } from "../db/schema.ts";
import { type AppEnv, readBody, refuse } from "../http.ts";

const MARKS_PER_PERSON = 2000;

const idSchema = z.string().min(1).max(120);

const readMarkId = (value: string) => {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw refuse(404, "not-found");
  return parsed.data;
};

async function findDayMarks(db: Database, userId: string): Promise<(DayMark & { id: string })[]> {
  const rows = await db
    .select()
    .from(dayMark)
    .where(eq(dayMark.userId, userId))
    .orderBy(asc(dayMark.day), asc(dayMark.createdAt));
  return rows.map(({ id, ...row }) => ({ id, ...dayMarkSchema.parse(row) }));
}

export const dayMarkRoutes = (db: Database) =>
  new Hono<AppEnv>()
    .get("/", async (c) => c.json({ marks: await findDayMarks(db, c.get("access").userId) }))
    .put("/:id", async (c) => {
      const { userId } = c.get("access");
      const id = readMarkId(c.req.param("id"));
      const values = await readBody(c, dayMarkSchema);
      const [others] = await db
        .select({ total: count() })
        .from(dayMark)
        .where(and(eq(dayMark.userId, userId), ne(dayMark.id, id)));
      if (others && others.total >= MARKS_PER_PERSON) throw refuse(409, "too-many-marks");
      await db
        .insert(dayMark)
        .values({ userId, id, ...values })
        .onConflictDoUpdate({ target: [dayMark.userId, dayMark.id], set: values });
      return c.body(null, 204);
    })
    .delete("/:id", async (c) => {
      const id = readMarkId(c.req.param("id"));
      await db
        .delete(dayMark)
        .where(and(eq(dayMark.userId, c.get("access").userId), eq(dayMark.id, id)));
      return c.body(null, 204);
    });
