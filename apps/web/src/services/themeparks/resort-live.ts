import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { lastsTheNight } from "./overnight.ts";
import { parkHours } from "./park-hours.ts";
import { type Performance, readPerformances } from "./performances.ts";
import { type QueueReport, readQueues } from "./queues.ts";
import {
  type RestaurantPeriods,
  type RestaurantStatuses,
  readRestaurantPeriods,
  readRestaurantStatuses,
} from "./restaurants.ts";

type KnownResort = {
  status: "known";
  queues: QueueReport;
  performances: Performance[] | null;
  restaurants: RestaurantStatuses;
  restaurantPeriods: RestaurantPeriods;
  measuredAt: number;
};
export type ResortLive = Live<KnownResort>;

const RESORT_LIVE_URL =
  "https://api.themeparks.wiki/v1/entity/e8d0207f-da8a-4048-bec8-117aa946b2c2/live";

const feedSchema = z.object({ liveData: z.array(z.looseObject({ entityType: z.string() })) });

export function parseResort(body: unknown, now: number): KnownResort | Unknown {
  const feed = feedSchema.safeParse(body);
  if (!feed.success) return UNKNOWN;
  const { liveData } = feed.data;
  return {
    status: "known",
    queues: readQueues(liveData),
    performances: readPerformances(liveData),
    restaurants: readRestaurantStatuses(liveData),
    restaurantPeriods: readRestaurantPeriods(liveData),
    measuredAt: now,
  };
}

export const createResortLiveStore = () =>
  createLiveStore({
    url: RESORT_LIVE_URL,
    refreshEveryMinutes: 5,
    parse: parseResort,
    pause: {
      canWait: (reading, now) =>
        lastsTheNight(parkHours.current(), reading, new Date(now).toISOString()),
      watch: parkHours.subscribe,
    },
  });

export const resortLive = createResortLiveStore();
