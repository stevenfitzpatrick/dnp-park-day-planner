import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createApp } from "../app.ts";
import * as schema from "../db/schema.ts";
import { answerNodeRequest } from "../node-listener.ts";
import { googleAnswering } from "./google.ts";
import { scriptedStardust } from "./stardust-script.ts";

const PORT = 4174;
const APP_URL = "http://127.0.0.1:4173";

globalThis.fetch = googleAnswering((code) => ({ email: code }));

const db = drizzle({ client: new PGlite(), schema });
await migrate(db, { migrationsFolder: new URL("../../migrations", import.meta.url).pathname });
const config = {
  databaseUrl: "postgresql://unused.example/db",
  secret: "a-made-up-secret-used-only-in-tests",
  google: { clientId: "client-id", clientSecret: "client-secret" },
  ownerEmail: "owner@example.com",
  appUrl: APP_URL,
  stardust: null,
};
const app = createApp(db, config, scriptedStardust);

createServer((incoming, outgoing) =>
  answerNodeRequest(incoming, outgoing, APP_URL, app.fetch),
).listen(PORT, "127.0.0.1");
