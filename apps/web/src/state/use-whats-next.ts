import { type Instant, parisDate } from "@planner/planning-engine";
import { useState, useSyncExternalStore } from "react";
import { daySoFar } from "./day-so-far.ts";
import { useFavourites } from "./favourites.ts";
import { useLiveQueues } from "./live-queues.ts";
import { useMenus } from "./menus.ts";
import { useMyDay } from "./my-day.ts";
import { useNextStop } from "./next-stop.ts";
import { parkHours } from "./park-hours.ts";
import { usePassedOver } from "./passed-over.ts";
import type { Performance } from "./performances.ts";
import { useRestaurantHours } from "./restaurants-on.ts";
import { useTrip } from "./trip-context.tsx";
import { resortWeather } from "./weather.ts";
import {
  type DaySoFar,
  factsFor,
  type WhatsNext,
  type WhatsNextInput,
  whatsNext,
} from "./whats-next.ts";

function useDaySoFar(now: Instant, performances: Performance[]): DaySoFar {
  const { trip } = useTrip();
  const { entries } = useMyDay();
  const today = parisDate(now);
  const nextStop = useNextStop(today);
  const bookings = trip.stage === "own" ? trip.plan.bookings : [];
  return daySoFar(entries, bookings, today, now, nextStop, performances);
}

function useInput(now: Instant): Omit<WhatsNextInput, "showingId"> | null {
  const { trip } = useTrip();
  const { rideIds: favouriteIds } = useFavourites();
  const { live, queues } = useLiveQueues();
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const weather = useSyncExternalStore(resortWeather.subscribe, resortWeather.current);
  const today = parisDate(now);
  const restaurants = useRestaurantHours(today, today, now);
  const { menus, isLoading } = useMenus();
  const passedOver = usePassedOver(Date.parse(now));
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  const day = useDaySoFar(now, performances);

  const isChecking =
    isLoading ||
    [hours, queues, weather, restaurants.hours].some(({ status }) => status === "checking");
  if (isChecking) return null;
  return {
    now,
    hours,
    queues,
    performances,
    weather,
    lands: restaurants.lands ?? [],
    adultPriceOf: menus?.adultPriceOf ?? (() => null),
    trip: trip.stage === "own" ? trip : null,
    favouriteIds,
    day,
    passedOver,
  };
}

export function useWhatsNext(now: Instant): { next: WhatsNext | null; isChecking: boolean } {
  const input = useInput(now);
  const [showingId, setShowingId] = useState<string | null>(null);
  const next = input && whatsNext({ ...input, showingId });
  if (next && next.id !== showingId) setShowingId(next.id);
  return { next, isChecking: input === null };
}

export function useFactsForHelper(now: Instant) {
  const input = useInput(now);
  return input && factsFor({ ...input, showingId: null });
}
