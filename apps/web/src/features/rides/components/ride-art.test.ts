import { expect, test } from "vitest";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import { ridePicture } from "./ride-art.tsx";

test("every ride has a picture of its own", () => {
  const ids = [...rideNames.keys()];
  expect(ids.filter((id) => !ridePicture(id)).map((id) => rideNames.get(id))).toEqual([]);
  expect(new Set(ids.map(ridePicture)).size).toBe(ids.length);
});
