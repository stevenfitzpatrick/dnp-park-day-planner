import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createApp } from "../app.ts";
import * as schema from "../db/schema.ts";
import { googleAnswering } from "./google.ts";

const PORT = 4174;
const APP_URL = "http://127.0.0.1:4173";

globalThis.fetch = googleAnswering((code) => ({ email: code }));

const db = drizzle({ client: new PGlite(), schema });
await migrate(db, { migrationsFolder: new URL("../../migrations", import.meta.url).pathname });
const app = createApp(db, {
  databaseUrl: "postgresql://unused.example/db",
  secret: "a-made-up-secret-used-only-in-tests",
  google: { clientId: "client-id", clientSecret: "client-secret" },
  ownerEmail: "owner@example.com",
  appUrl: APP_URL,
});

createServer(async (incoming, outgoing) => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers))
    if (value !== undefined) headers.set(name, String(value));
  const chunks: Uint8Array[] = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const { method = "GET", url = "/" } = incoming;
  const hasBody = method !== "GET" && method !== "HEAD";
  const response = await app.request(new URL(url, APP_URL), {
    method,
    headers,
    ...(hasBody && { body: Buffer.concat(chunks) }),
  });
  for (const [name, value] of response.headers)
    if (name !== "set-cookie") outgoing.setHeader(name, value);
  outgoing.setHeader("set-cookie", response.headers.getSetCookie());
  outgoing.writeHead(response.status);
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(PORT, "127.0.0.1");
