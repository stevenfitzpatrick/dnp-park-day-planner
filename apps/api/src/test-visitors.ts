import { makeSignature } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { z } from "zod";
import { createAuth } from "./auth.ts";
import type { Config } from "./config.ts";
import type { Database } from "./db/database.ts";
import { appInvite, user } from "./db/schema.ts";
import { readBody, refuse } from "./http.ts";

const visitorSchema = z.object({
  id: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
  name: z.string().min(1).max(60),
});

/** Signs in without Google, so only a local copy may ever serve this. */
export function testVisitors(db: Database, config: Config) {
  const auth = createAuth(db, config);
  return new Hono().post("/api/test-visitors", async (c) => {
    if (c.req.header("origin") !== config.appUrl) throw refuse(403, "wrong-origin");
    const { id, name } = await readBody(c, visitorSchema);
    const email = `${id}@visitors.example`;
    await db.delete(user).where(eq(user.email, email));
    await db.insert(user).values({ id: `visitor-${id}`, name, email, emailVerified: true });
    await db.insert(appInvite).values({ email }).onConflictDoNothing();

    const { internalAdapter, authCookies, secret } = await auth.$context;
    const session = await internalAdapter.createSession(`visitor-${id}`);
    const { sessionToken } = authCookies;
    const { path, httpOnly, secure } = sessionToken.attributes;
    const signature = await makeSignature(session.token, secret);
    setCookie(c, sessionToken.name, `${session.token}.${signature}`, {
      path: path ?? "/",
      httpOnly: httpOnly ?? true,
      secure: secure ?? false,
      sameSite: "lax",
      maxAge: auth.options.session.expiresIn,
    });
    return c.body(null, 204);
  });
}
