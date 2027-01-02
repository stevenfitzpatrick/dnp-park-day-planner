import { type Instant, parisDate } from "@planner/planning-engine";
import { useState, useSyncExternalStore } from "react";
import { useHopesOn } from "@/features/day-plan/hooks/use-wish-list.ts";
import { daySoFar } from "@/features/day-plan/utils/day-so-far.ts";
import { useNextStop } from "@/features/day-plan/utils/next-stop.ts";
import { useMenus } from "@/features/dining/hooks/use-menus.ts";
import { useRestaurantHours } from "@/features/dining/hooks/use-restaurants-on.ts";
import { useLiveQueues } from "@/features/rides/hooks/use-live-queues.ts";
import { useFavourites } from "@/features/rides/state/favourites.ts";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { resortWeather } from "@/features/weather/state/weather.ts";
import { parkHours } from "@/services/themeparks/park-hours.ts";
import type { Performance } from "@/services/themeparks/performances.ts";
import { useAppetite } from "../state/appetite.ts";
import { usePassedOver } from "../state/passed-over.ts";
import {
  type DaySoFar,
  type WhatsNext,
  type WhatsNextInput,
  whatsNext,
} from "../utils/whats-next.ts";

function useDaySoFar(now: Instant, performances: Performance[]): DaySoFar {
  const { trip, entries } = useTrip();
  const today = parisDate(now);
  const nextStop = useNextStop(today);
  const bookings = trip.stage === "own" ? trip.plan.bookings : [];
  return daySoFar(entries, bookings, today, now, nextStop, performances);
}

/** Null while any live feed is still loading. */
export function useWhatsNextInput(now: Instant): WhatsNextInput | null {
  const { trip } = useTrip();
  const { rideIds: favouriteIds } = useFavourites();
  const { live, queues } = useLiveQueues();
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const weather = useSyncExternalStore(resortWeather.subscribe, resortWeather.current);
  const today = parisDate(now);
  const restaurants = useRestaurantHours(today, today, now);
  const { menus } = useMenus();
  const hopes = useHopesOn(today);
  const passedOver = usePassedOver(Date.parse(now));
  const appetite = useAppetite(now);
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  const day = useDaySoFar(now, performances);

  const isWaitingForFeeds = [hours, queues, weather, restaurants.hours].some(
    ({ status }) => status === "checking",
  );
  return isWaitingForFeeds
    ? null
    : {
        now,
        hours,
        queues,
        performances,
        weather,
        lands: restaurants.lands ?? [],
        adultPriceOf: menus?.adultPriceOf ?? (() => null),
        trip: trip.stage === "own" ? trip : null,
        favouriteIds,
        wishes: hopes.map(({ wish, day: hopedFor }) => ({
          rideId: wish.rideId,
          isForToday: hopedFor !== null,
        })),
        day,
        passedOver,
        showingId: null,
        appetite,
      };
}

export function useWhatsNext(now: Instant): { next: WhatsNext | null; isChecking: boolean } {
  const input = useWhatsNextInput(now);
  const { isLoading } = useMenus();
  const [showingId, setShowingId] = useState<string | null>(null);
  const answer = input && whatsNext({ ...input, showingId });
  const needsPrices =
    isLoading && [answer?.result.decision, answer?.instead].some((d) => d?.kind === "meal");
  const next = needsPrices ? null : answer;
  if (next && next.id !== showingId) setShowingId(next.id);
  return { next, isChecking: input === null || needsPrices };
}
