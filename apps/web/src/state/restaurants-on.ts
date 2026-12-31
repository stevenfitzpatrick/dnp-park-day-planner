import type { Instant } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { askNothing } from "./live-store.ts";
import { resortLive } from "./resort-live.ts";
import {
  hoursFromLiveFeed,
  type LandOnDay,
  liveFeedHasHoursFor,
  type RestaurantHours,
  restaurantHours,
  restaurantList,
  restaurantsOnDay,
} from "./restaurants.ts";

export function useRestaurantHours(
  day: string,
  today: string,
  now: Instant,
): { hours: RestaurantHours; lands: LandOnDay[] | null } {
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const isInLiveFeed = day === today && liveFeedHasHoursFor(live, day);
  const isWaiting = day === today && live.status === "checking";
  const list = useSyncExternalStore(
    isInLiveFeed ? restaurantList.subscribe : askNothing,
    restaurantList.current,
  );
  const schedules = useSyncExternalStore(
    isInLiveFeed || isWaiting ? askNothing : restaurantHours.subscribe,
    restaurantHours.current,
  );
  const hours = isInLiveFeed && live.status === "known" ? hoursFromLiveFeed(list, live) : schedules;
  const lands =
    hours.status === "known" ? restaurantsOnDay(hours.restaurants, live, day, now) : null;
  return { hours, lands };
}
