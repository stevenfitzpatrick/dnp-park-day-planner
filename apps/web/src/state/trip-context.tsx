import { type Recommendation, recommend, type Snapshot } from "@planner/planning-engine";
import {
  createContext,
  type Dispatch,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import { useToday } from "./clock.ts";
import { loadTrip, saveTrip } from "./storage.ts";
import { onToday, type Trip, type TripAction, toSnapshot, tripReducer } from "./trip.ts";

type TripContextValue = {
  trip: Trip;
  snapshot: Snapshot;
  /** The one shared answer. Now, Today and Playground all read this. */
  recommendation: Recommendation;
  dispatch: Dispatch<TripAction>;
};

const TripContext = createContext<TripContextValue | null>(null);

const reduceOnToday = (trip: Trip, { action, today }: { action: TripAction; today: string }) =>
  tripReducer(onToday(trip, today), action);

export function TripProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const [stored, send] = useReducer(reduceOnToday, undefined, loadTrip);
  const trip = useMemo(() => onToday(stored, today), [stored, today]);
  const dispatch = useCallback((action: TripAction) => send({ action, today }), [today]);
  useEffect(() => saveTrip(trip), [trip]);
  const value = useMemo(() => {
    const snapshot = toSnapshot(trip);
    return { trip, snapshot, recommendation: recommend(snapshot, trip.plan.preferences), dispatch };
  }, [trip, dispatch]);
  return <TripContext value={value}>{children}</TripContext>;
}

export function useTrip(): TripContextValue {
  const value = useContext(TripContext);
  if (!value) throw new Error("useTrip must be used inside TripProvider");
  return value;
}
