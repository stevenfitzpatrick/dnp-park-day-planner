import type { Instant } from "@planner/planning-engine";
import { z } from "zod";

export const ENTITY_URL = "https://api.themeparks.wiki/v1/entity";
export const RESORT_URL = `${ENTITY_URL}/e8d0207f-da8a-4048-bec8-117aa946b2c2`;

export const feedInstant = z.iso
  .datetime({ offset: true })
  .transform((value): Instant => new Date(value).toISOString());

export const childrenSchema = z.object({
  children: z.array(
    z.looseObject({
      id: z.string(),
      name: z.string().min(1),
      entityType: z.string(),
      externalId: z.string().nullish(),
      parentId: z.string().nullish(),
    }),
  ),
});
