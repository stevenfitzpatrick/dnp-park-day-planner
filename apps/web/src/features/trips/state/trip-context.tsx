import type { Snapshot } from "@planner/planning-engine";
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
import { type DayEntry, doneRideIds, useMyDay } from "@/features/day-plan/state/my-day.ts";
import { useNextStopSync } from "@/features/day-plan/utils/next-stop.ts";
import { toPlannerIds, useFavouritesSync } from "@/features/rides/state/favourites.ts";
import { useToday } from "@/shared/hooks/clock.ts";
import { onToday, type Trip, type TripAction, toSnapshot } from "../utils/trip.ts";
import {
  createTripStore,
  openTripIn,
  type TripState,
  type TripStore,
  tripCovering,
} from "./trip-store.ts";

type TripContextValue = {
  trip: Trip;
  snapshot: Snapshot;
  dispatch: Dispatch<TripAction>;
  /** What this person saved, for the days that belong to a trip. */
  entries: DayEntry[];
};

const TripContext = createContext<TripContextValue | null>(null);
const TripsContext = createContext<{ state: TripState; store: TripStore } | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const [store] = useState(createTripStore);
  const state = useSyncExternalStore(store.subscribe, store.current);
  const open = openTripIn(state);
  const { entries: saved } = useMyDay();
  useFavouritesSync();
  useNextStopSync();
  const entries = useMemo(
    () => saved.filter(({ day }) => tripCovering(state, day)),
    [saved, state],
  );
  const trip = useMemo(() => onToday(open, today), [open, today]);
  const dispatch = useCallback(
    (action: TripAction) => store.dispatch(action, today),
    [store, today],
  );
  const value = useMemo(() => {
    const planned = toSnapshot(trip);
    const ridden = toPlannerIds(doneRideIds(entries, trip.day));
    const snapshot = { ...planned, completedActivityIds: [...new Set(ridden)] };
    return { trip, snapshot, dispatch, entries };
  }, [trip, entries, dispatch]);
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
