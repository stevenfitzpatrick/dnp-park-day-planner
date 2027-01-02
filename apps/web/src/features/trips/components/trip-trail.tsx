import { TrailMeter } from "@/shared/components/ui/trail-meter.tsx";
import type { TripDates } from "../utils/trip.ts";
import { tripProgress } from "../utils/trip-cheer.ts";

export function TripTrail({ dates, today }: { dates: TripDates; today: string }) {
  const progress = tripProgress(dates, today);
  if (!progress || progress.days === 1) return null;
  const { day, days } = progress;
  const left = days - day;
  return (
    <div className="mb-3.5 border-line border-b pb-3.5">
      <TrailMeter
        label={`Day ${day} of ${days}`}
        aside={left === 0 ? "Last day" : `${left} more ${left === 1 ? "day" : "days"}`}
        step={day}
        steps={days}
      />
    </div>
  );
}
