import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import {
  everyTrip,
  type ListedTrip,
  openTripId,
  type TripState,
  tripCovering,
} from "@/features/trips/state/trip-store.ts";
import { useToday } from "@/shared/hooks/clock.ts";
import { useWishes } from "../state/wishes.ts";
import { type Hope, hopesFor, hopesOn } from "../utils/wish-list.ts";

/** The trip a wish goes on: today's, or the open one while it is still to come. */
export function tripForWishes(state: TripState, today: string): ListedTrip | undefined {
  const open = everyTrip(state).find(({ id }) => id === openTripId(state));
  const isAhead = open?.trip.plan.dates && open.trip.plan.dates.first > today;
  return tripCovering(state, today) ?? (isAhead ? open : undefined);
}

export function useWishList(trip: ListedTrip | undefined): Hope[] {
  const today = useToday();
  const { wishes } = useWishes();
  return trip ? hopesFor(wishes, trip, today) : [];
}

export function useHopesOn(day: string): Hope[] {
  const { entries } = useTrip();
  const { state } = useTrips();
  const trip = tripCovering(state, day);
  const hopes = useWishList(trip);
  return trip ? hopesOn(hopes, trip.trip.plan, entries, day) : [];
}
