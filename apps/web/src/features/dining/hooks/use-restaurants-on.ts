import type { Instant } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { useDay } from "@/features/resort/hooks/use-day.tsx";
import { askNothing } from "@/services/live-store.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import {
  closedAllDay,
  hoursFromLiveFeed,
  type LandOnDay,
  liveFeedHasHoursFor,
  type RestaurantHours,
  restaurantHours,
  restaurantList,
  restaurantsOnDay,
} from "@/services/themeparks/restaurants.ts";

export function useRestaurantsOn(day: string) {
  const { now, today } = useDay();
  return useRestaurantHours(day, today, now);
}

export function useRestaurantHours(
  day: string,
  today: string,
  now: Instant,
  isNeeded = true,
): { hours: RestaurantHours; lands: LandOnDay[] | null } {
  const live = useSyncExternalStore(
    isNeeded ? resortLive.subscribe : askNothing,
    resortLive.current,
  );
  const isInLiveFeed = day === today && liveFeedHasHoursFor(live, day);
  const isWaiting = day === today && live.status === "checking";
  const list = useSyncExternalStore(
    isNeeded && isInLiveFeed ? restaurantList.subscribe : askNothing,
    restaurantList.current,
  );
  const schedules = useSyncExternalStore(
    !isNeeded || isInLiveFeed || isWaiting ? askNothing : restaurantHours.subscribe,
    restaurantHours.current,
  );
  const hours = isInLiveFeed && live.status === "known" ? hoursFromLiveFeed(list, live) : schedules;
  const lands =
    hours.status === "known" ? restaurantsOnDay(hours.restaurants, live, day, now) : null;
  return { hours, lands };
}

const NONE_CLOSED: ReadonlySet<string> = new Set();

export function useClosedToday(
  today: string,
  now: Instant,
  isNeeded: boolean,
): ReadonlySet<string> {
  const live = useSyncExternalStore(
    isNeeded ? resortLive.subscribe : askNothing,
    resortLive.current,
  );
  const { lands } = useRestaurantHours(today, today, now, isNeeded);
  return isNeeded ? closedAllDay(lands, live, today) : NONE_CLOSED;
}
