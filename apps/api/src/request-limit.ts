import { sql } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import type { Database } from "./db/database.ts";
import { requestCount } from "./db/schema.ts";
import { type AppEnv, refuse } from "./http.ts";

export const REQUESTS_PER_MINUTE = 300;
const MINUTE_MS = 60_000;

async function countRequest(db: Database, userId: string, now: Date): Promise<number> {
  const { count, startedAt } = requestCount;
  const isOver = sql`${startedAt} <= ${new Date(now.getTime() - MINUTE_MS).toISOString()}`;
  const [counted] = await db
    .insert(requestCount)
    .values({ userId, count: 1, startedAt: now })
    .onConflictDoUpdate({
      target: requestCount.userId,
      set: {
        count: sql`case when ${isOver} then 1 else ${count} + 1 end`,
        startedAt: sql`case when ${isOver} then excluded.started_at else ${startedAt} end`,
      },
    })
    .returning({ count });
  return counted?.count ?? 1;
}

export const limitRequests = (db: Database) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const requests = await countRequest(db, c.get("person").userId, new Date());
    if (requests > REQUESTS_PER_MINUTE) throw refuse(429, "too-many-requests");
    await next();
  });
