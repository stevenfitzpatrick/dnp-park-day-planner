import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

const { DATABASE_URL, VERCEL_ENV } = process.env;

if (VERCEL_ENV !== "production" || !DATABASE_URL) {
  console.log("Database left alone: not a live release, or no database is connected.");
} else {
  const migrationsFolder = new URL("migrations", import.meta.url).pathname;
  await migrate(drizzle(DATABASE_URL), { migrationsFolder });
  console.log("Database tables are up to date.");
}
