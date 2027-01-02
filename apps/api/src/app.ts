import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { findInvitation } from "./access.ts";
import { createAuth, deleteUnfinishedSignUps } from "./auth.ts";
import type { Config } from "./config.ts";
import type { Database } from "./db/database.ts";
import { type AppEnv, refuse } from "./http.ts";
import { limitRequests } from "./request-limit.ts";
import { dayEntryRoutes } from "./routes/day-entries.ts";
import { dayMarkRoutes } from "./routes/day-marks.ts";
import { favouriteRoutes } from "./routes/favourites.ts";
import { invitationRoutes } from "./routes/invitations.ts";
import { inviteRoutes } from "./routes/invites.ts";
import { deleteAccount, meRoutes } from "./routes/me.ts";
import { peopleRoutes } from "./routes/people.ts";
import { stardustRoutes } from "./routes/stardust.ts";
import { tripRoutes } from "./routes/trips.ts";
import { wishRoutes } from "./routes/wishes.ts";
import type { Stardust } from "./stardust/stardust.ts";

const LARGEST_BODY = 64 * 1024;
const LARGEST_CHAT = 512 * 1024;
const CHAT_PATH = "/api/stardust";

const logFailure = (error: unknown) =>
  console.error("Request failed:", error instanceof Error ? error.name : "unknown");

export function createApp(db: Database, config: Config, stardust: Stardust | null = null) {
  const auth = createAuth(db, config);

  const forPeople = new Hono<AppEnv>()
    .use(async (c, next) => {
      const { response, headers } = await auth.api.getSession({
        headers: c.req.raw.headers,
        returnHeaders: true,
      });
      for (const cookie of headers.getSetCookie()) c.header("set-cookie", cookie, { append: true });
      if (!response) throw refuse(401, "signed-out");
      const { id, email, name } = response.user;
      c.set("person", { userId: id, email, name });
      await next();
    })
    .use(limitRequests(db))
    .delete("/me", async (c) => {
      await deleteAccount(db, c.get("person"));
      return c.body(null, 204);
    })
    .use(async (c, next) => {
      const person = c.get("person");
      const invitation = await findInvitation(db, config.ownerEmail, person.email);
      if (!invitation) throw refuse(403, "access-removed");
      c.set("access", { ...person, ...invitation });
      await next();
    })
    .route("/me", meRoutes())
    .route("/favourites", favouriteRoutes(db))
    .route("/day-entries", dayEntryRoutes(db))
    .route("/day-marks", dayMarkRoutes(db))
    .route("/wishes", wishRoutes(db))
    .route("/trips", tripRoutes(db))
    .route("/trips", peopleRoutes(db))
    .route("/invitations", invitationRoutes(db))
    .route("/invites", inviteRoutes(db))
    .route("/stardust", stardustRoutes(db, stardust));

  const app = new Hono()
    .basePath("/api")
    .use(async (c, next) => {
      const changesSomething = !["GET", "HEAD"].includes(c.req.method);
      if (changesSomething && c.req.header("origin") !== config.appUrl)
        throw refuse(403, "wrong-origin");
      await next();
      c.header("cache-control", "no-store");
    })
    .use((c, next) =>
      bodyLimit({
        maxSize: c.req.path === CHAT_PATH ? LARGEST_CHAT : LARGEST_BODY,
        onError: () => c.json({ error: "too-large" }, 413),
      })(c, next),
    )
    .post("/auth/sign-in/social", (c) => auth.handler(c.req.raw))
    .get("/auth/callback/google", async (c) => {
      try {
        await deleteUnfinishedSignUps(db);
        return await auth.handler(c.req.raw);
      } catch (error) {
        logFailure(error);
        return c.redirect(`${config.appUrl}/sign-in?error=server-error`);
      }
    })
    .post("/auth/sign-out", (c) => auth.handler(c.req.raw))
    .all("/auth/*", (c) => c.json({ error: "not-found" }, 404))
    .route("/", forPeople);

  app.notFound((c) => c.json({ error: "not-found" }, 404));
  app.onError((error, c) => {
    if (error instanceof HTTPException) return error.getResponse();
    logFailure(error);
    return c.json({ error: "server-error" }, 500);
  });
  return app;
}
