import { mkdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createApp } from "./app.ts";
import type { Config } from "./config.ts";
import * as schema from "./db/schema.ts";
import { notReady, readConfigOrExplain } from "./index.ts";
import { testVisitors } from "./test-visitors.ts";

export { answerNodeRequest } from "./node-listener.ts";

const NEVER_CONTACTED = "postgresql://unused.example/db";

const onlyForTestVisitors: Omit<Config, "appUrl"> = {
  databaseUrl: NEVER_CONTACTED,
  secret: "a-made-up-secret-for-test-visitors-on-a-local-copy",
  google: { clientId: "not-set", clientSecret: "not-set" },
  ownerEmail: "owner@visitors.example",
};

type LocalOptions = {
  settings: Record<string, string | undefined>;
  appUrl: string;
  databaseFolder: string;
  migrationsFolder: string;
};

export async function startLocalApi(options: LocalOptions) {
  await mkdir(options.databaseFolder, { recursive: true });
  const client = await PGlite.create(options.databaseFolder);
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: options.migrationsFolder });
  const settings = readConfigOrExplain({
    ...options.settings,
    APP_URL: options.appUrl,
    DATABASE_URL: NEVER_CONTACTED,
  });
  const config = settings ?? { ...onlyForTestVisitors, appUrl: options.appUrl };
  const app = createApp(db, config);
  const visitors = testVisitors(db, config);

  return {
    async answer(request: Request): Promise<Response> {
      const { pathname } = new URL(request.url);
      if (pathname === "/api/test-visitors") return visitors.fetch(request);
      if (settings) return app.fetch(request);
      if (pathname === "/api/auth/sign-in/social") return notReady(request);
      const response = await app.fetch(request);
      return response.status === 401 ? notReady(request) : response;
    },
    close: () => client.close(),
  };
}
