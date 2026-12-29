import { type Recommendation, recommend, type Snapshot } from "@planner/planning-engine";
import {
  createContext,
  type Dispatch,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import { loadTrip, saveTrip } from "./storage.ts";
import { type Trip, type TripAction, toSnapshot, tripReducer } from "./trip.ts";

type TripContextValue = {
  trip: Trip;
  snapshot: Snapshot;
  /** The one shared answer. Now, Today and Playground all read this. */
  recommendation: Recommendation;
  dispatch: Dispatch<TripAction>;
};

const TripContext = createContext<TripContextValue | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const [trip, dispatch] = useReducer(tripReducer, undefined, loadTrip);
  useEffect(() => saveTrip(trip), [trip]);
  const value = useMemo(() => {
    const snapshot = toSnapshot(trip);
    return { trip, snapshot, recommendation: recommend(snapshot, trip.plan.preferences), dispatch };
  }, [trip]);
  return <TripContext value={value}>{children}</TripContext>;
}

export function useTrip(): TripContextValue {
  const value = useContext(TripContext);
  if (!value) throw new Error("useTrip must be used inside TripProvider");
  return value;
}
