import { mkdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./db/schema.ts";
import { serve } from "./index.ts";

export { answerNodeRequest } from "./node-listener.ts";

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
  const neverContacted = "postgresql://unused.example/db";
  return {
    answer: serve(
      { ...options.settings, APP_URL: options.appUrl, DATABASE_URL: neverContacted },
      () => db,
    ),
    close: () => client.close(),
  };
}
