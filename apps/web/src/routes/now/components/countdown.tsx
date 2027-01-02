import { daysBetween, parisDate } from "@planner/planning-engine";
import { Sparkles } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { isBeforeTodaysOpening, parkHours } from "@/services/themeparks/park-hours.ts";
import { useCurrentTime } from "@/shared/hooks/clock.ts";

export function Countdown() {
  const { trip } = useTrip();
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const now = useCurrentTime();
  if (trip.stage !== "own" || !trip.plan.dates) return null;
  const days = daysBetween(parisDate(now), trip.plan.dates.first);
  if (days < 0 || (days === 0 && !isBeforeTodaysOpening(hours, now))) return null;
  return (
    <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1 font-bold text-on-sun desk:text-lg">
      <Sparkles aria-hidden="true" size={18} className="shrink-0" />
      {days === 0 ? "You arrive today!" : `${days} ${days === 1 ? "day" : "days"} until you arrive`}
    </p>
  );
}
