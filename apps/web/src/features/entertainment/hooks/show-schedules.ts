import { toMs } from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { childrenSchema, ENTITY_URL, feedInstant, RESORT_URL } from "@/services/themeparks/feed.ts";
import {
  MEET_OR_VIEWING_AREA_CODE,
  type Performance,
  performanceOf,
} from "@/services/themeparks/performances.ts";

type KnownSchedules = {
  status: "known";
  performances: Performance[];
  missingNames: string[];
  measuredAt: number;
};
export type ShowSchedules = Live<KnownSchedules>;

const scheduleSchema = z.object({
  schedule: z.array(
    z.object({
      description: z.string().nullish(),
      openingTime: feedInstant.nullish(),
      closingTime: feedInstant.nullish().catch(null),
    }),
  ),
});
const answersSchema = z.array(
  z.object({
    code: z.string(),
    name: z.string(),
    parentId: z.string().nullish(),
    schedule: z.unknown(),
  }),
);

export async function askForShowSchedules(ask: (url: string) => Promise<unknown>) {
  const { children } = childrenSchema.parse(await ask(`${RESORT_URL}/children`));
  const shows = children.filter(
    ({ entityType, externalId }) =>
      entityType === "SHOW" && !MEET_OR_VIEWING_AREA_CODE.test(externalId ?? ""),
  );
  return Promise.all(
    shows.map(async ({ id, name, externalId, parentId }) => ({
      code: externalId ?? "",
      name,
      parentId,
      schedule: await ask(`${ENTITY_URL}/${encodeURIComponent(id)}/schedule`).catch(() => null),
    })),
  );
}

export function parseShowSchedules(body: unknown, now: number): KnownSchedules | Unknown {
  const answers = answersSchema.safeParse(body);
  if (!answers.success) return UNKNOWN;
  const read = answers.data.map(({ code, name, parentId, schedule }) => ({
    code,
    name,
    parentId,
    feed: scheduleSchema.safeParse(schedule),
  }));
  if (!read.some(({ feed }) => feed.success)) return UNKNOWN;
  return {
    status: "known",
    performances: read
      .flatMap(({ code, name, parentId, feed }) =>
        (feed.data?.schedule ?? []).flatMap(({ description, openingTime, closingTime }) =>
          openingTime && description === "Performance Time"
            ? [
                performanceOf({
                  code,
                  name,
                  parkId: parentId,
                  startsAt: openingTime,
                  endsAt: closingTime,
                }),
              ]
            : [],
        ),
      )
      .sort((a, b) => toMs(a.startsAt) - toMs(b.startsAt)),
    missingNames: read.filter(({ feed }) => !feed.success).map(({ name }) => name),
    measuredAt: now,
  };
}

export const showSchedules = createLiveStore({
  url: askForShowSchedules,
  refreshEveryMinutes: 60,
  keepForMinutes: 12 * 60,
  parse: parseShowSchedules,
});
