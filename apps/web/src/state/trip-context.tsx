import {
  type Preferences,
  type Recommendation,
  recommend,
  type Snapshot,
} from "@planner/planning-engine";
import {
  createContext,
  type Dispatch,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useToday } from "./clock.ts";
import { toPlannerIds, useFavourites } from "./favourites.ts";
import { doneRideIds, useMyDay } from "./my-day.ts";
import { onToday, type Trip, type TripAction, toSnapshot } from "./trip.ts";
import { createTripStore, openTripIn, type TripState, type TripStore } from "./trip-store.ts";

type TripContextValue = {
  trip: Trip;
  snapshot: Snapshot;
  /** The trip's preferences with this person's own favourites. */
  preferences: Preferences;
  /** The answer for the sample day in the Playground. Now asks `whatsNext` instead. */
  recommendation: Recommendation;
  dispatch: Dispatch<TripAction>;
};

const TripContext = createContext<TripContextValue | null>(null);
const TripsContext = createContext<{ state: TripState; store: TripStore } | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const [store] = useState(createTripStore);
  const state = useSyncExternalStore(store.subscribe, store.current);
  const open = openTripIn(state);
  const { rideIds } = useFavourites();
  const { entries } = useMyDay();
  const trip = useMemo(() => onToday(open, today), [open, today]);
  const dispatch = useCallback(
    (action: TripAction) => store.dispatch(action, today),
    [store, today],
  );
  const value = useMemo(() => {
    const planned = toSnapshot(trip);
    const ridden = toPlannerIds(doneRideIds(entries, trip.day));
    const completedActivityIds = [...new Set([...planned.completedActivityIds, ...ridden])];
    const snapshot = { ...planned, completedActivityIds };
    const preferences = { ...trip.plan.preferences, favouriteIds: toPlannerIds(rideIds) };
    return {
      trip,
      snapshot,
      preferences,
      recommendation: recommend(snapshot, preferences),
      dispatch,
    };
  }, [trip, rideIds, entries, dispatch]);
  const trips = useMemo(() => ({ state, store }), [state, store]);
  return (
    <TripsContext value={trips}>
      <TripContext value={value}>{children}</TripContext>
    </TripsContext>
  );
}

export function useTrip(): TripContextValue {
  const value = useContext(TripContext);
  if (!value) throw new Error("useTrip must be used inside TripProvider");
  return value;
}

/** Every trip on this device and in the account, rather than only the open one. */
export function useTrips() {
  const value = useContext(TripsContext);
  if (!value) throw new Error("useTrips must be used inside TripProvider");
  return value;
}
