import { daysBetween, parisDate } from "@planner/planning-engine";
import { Sparkles } from "lucide-react";
import { useTrip } from "../state/trip-context.tsx";

/** Uses the real date in Paris, unlike the rest of the screen, which runs on the demo clock. */
export function Countdown() {
  const { trip } = useTrip();
  if (trip.stage !== "own" || !trip.plan.dates) return null;
  const days = daysBetween(parisDate(new Date().toISOString()), trip.plan.dates.first);
  if (days < 0) return null;
  return (
    <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1 font-bold text-on-sun desk:text-lg">
      <Sparkles aria-hidden="true" size={18} className="shrink-0" />
      {days === 0 ? "You arrive today!" : `${days} ${days === 1 ? "day" : "days"} until you arrive`}
    </p>
  );
}
