import { useSyncExternalStore } from "react";
import { z } from "zod";
import { createPersonalStore, type Personal } from "@/features/trips/state/personal-store.ts";
import { TRIP_KEY } from "@/services/storage.ts";
import { feedIdByRide } from "@/services/themeparks/catalog/ride-feed.ts";

const favouritesSchema = z.object({
  owner: z.string().nullable(),
  /** The live feed's ride ids. */
  rideIds: z.array(z.string()),
  unsent: z.record(z.string(), z.boolean()),
});
type Favourites = Personal<string[], boolean>;

const tripWithFavouritesSchema = z.object({
  plan: z.object({ preferences: z.object({ favouriteIds: z.array(z.string()) }) }),
});
const serverSchema = z.object({ rideIds: z.array(z.string()) });

/** Favourites used to be part of the trip, under our own ride ids. */
function favouritesFromTrip(): Favourites | null {
  const trip = tripWithFavouritesSchema.safeParse(
    JSON.parse(localStorage.getItem(TRIP_KEY) ?? "null"),
  );
  if (!trip.success) return null;
  const items = trip.data.plan.preferences.favouriteIds.flatMap((id) => feedIdByRide[id] ?? []);
  return { owner: null, items, unsent: {} };
}

const store = createPersonalStore<string[], boolean>({
  key: "park-day-planner:favourites",
  path: "/favourites",
  none: [],
  read: (saved) => {
    const { data } = favouritesSchema.safeParse(saved);
    if (!data) return favouritesFromTrip();
    const { rideIds: items, ...rest } = data;
    return { ...rest, items };
  },
  write: ({ items: rideIds, ...rest }) => ({ ...rest, rideIds }),
  withChange: (rideIds, id, isFavourite) => {
    const others = rideIds.filter((other) => other !== id);
    return isFavourite ? [...others, id] : others;
  },
  allAsChanges: (rideIds) => Object.fromEntries(rideIds.map((id) => [id, true])),
  requestFor: (isFavourite) => ({ method: isFavourite ? "PUT" : "DELETE" }),
  readAnswer: (body) => serverSchema.parse(body).rideIds,
});

export const favourites = { ...store, choose: store.change };

/** Favourites reach the account only while something is subscribed, so the app always is. */
export const useFavouritesSync = () => {
  useSyncExternalStore(store.subscribe, store.current);
};

export function useFavourites() {
  const { items: rideIds, unsent } = useSyncExternalStore(store.subscribe, store.current);
  return { rideIds, hasUnsent: Object.keys(unsent).length > 0 };
}

const rideByFeedId = new Map(Object.entries(feedIdByRide).map(([id, feedId]) => [feedId, id]));

/** The made-up park a trip is planned in knows only some rides, under our own ids. */
export const toPlannerIds = (rideIds: string[]) =>
  rideIds.flatMap((id) => rideByFeedId.get(id) ?? []);
