import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, test } from "vitest";

const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";

const migration = (name: string) =>
  readFile(new URL(`../../migrations/${name}.sql`, import.meta.url), "utf8");

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.waitReady;
});

afterAll(() => db.close());

test("favourites picked on a trip move to the person who created it", async () => {
  await db.exec(await migration("0000_accounts_and_trips"));
  for (const person of ["alex", "sam"])
    await db.query(
      `insert into "user" (id, name, email, email_verified) values ($1, $1, $1 || '@example.com', true)`,
      [person],
    );
  const saveTrip = (owner: string, preferences: unknown) =>
    db.query(
      "insert into trip (id, owner_id, plan, plan_version) values (gen_random_uuid(), $1, $2, 1)",
      [owner, { preferences }],
    );
  await saveTrip("alex", { favouriteIds: ["big-thunder", "dumbo", "gone"] });
  await saveTrip("alex", { favouriteIds: ["big-thunder"] });
  await saveTrip("sam", { favouriteIds: [] });
  await saveTrip("sam", {});
  await db.exec(await migration("0001_favourite_rides"));
  const { rows } = await db.query("select user_id, ride_id from favourite_ride order by ride_id");
  expect(rows).toEqual([
    { user_id: "alex", ride_id: DUMBO },
    { user_id: "alex", ride_id: BIG_THUNDER },
  ]);
});
