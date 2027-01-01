import { parisDate } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { useCurrentTime } from "@/shared/hooks/clock.ts";

export function useDay() {
  const { trip } = useTrip();
  const now = useCurrentTime();
  const today = parisDate(now);
  const label = <p className="px-2 py-2 text-muted text-sm">Today</p>;
  return { trip, now, today, label };
}

export function useTodaysShows() {
  const { now, today } = useDay();
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  return { status: live.status, performances, day: today, now };
}
