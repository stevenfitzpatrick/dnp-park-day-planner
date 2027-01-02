import { formatParisTime } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { parks } from "@/features/resort/components/day-cards.tsx";
import { hoursByPark, parkHoursFor } from "@/services/themeparks/day-times.ts";
import { useToday } from "@/shared/hooks/clock.ts";
import { useTrip } from "../state/trip-context.tsx";

export function DayParkHours({ day }: { day: string }) {
  const { stay, parkByDay } = useTrip().trip.plan;
  const today = useToday();
  const store = parkHoursFor(day, today);
  const feed = useSyncExternalStore(store.subscribe, store.current);
  if (day < today) return null;

  const chosen = parks.find(({ id }) => id === parkByDay[day]);
  const wantsEarlyAccess = stay.extraMagicTime !== false;
  const line = (words: string, detail: string | null) => (
    <HoursLine words={words} detail={wantsEarlyAccess ? detail : null} />
  );
  const hoursLines = () => {
    if (feed.status === "checking") return line("Checking park hours", "One moment");
    if (feed.status === "unknown") return line("Park hours unknown", "Not available right now");
    const groups = hoursByPark(feed.parks, day, chosen?.id);
    if (!groups.some(({ hours }) => hours))
      return line("Park hours not published yet", "They'll appear here");
    return groups.map(({ name, hours }) => (
      <div key={name}>
        {hours
          ? line(
              `${chosen ? "Open" : `${name ?? "Parks"} open`} ${formatParisTime(hours.opensAt)} to ${formatParisTime(hours.closesAt)}`,
              hours.earlyEntryFrom && `Early access from ${formatParisTime(hours.earlyEntryFrom)}`,
            )
          : line(`${name} hours not published yet`, null)}
      </div>
    ));
  };
  return (
    <>
      {chosen && <p className="text-sm">{chosen.name}</p>}
      {hoursLines()}
    </>
  );
}

function HoursLine({ words, detail }: { words: string; detail: string | null }) {
  return (
    <p className="flex flex-col text-sm tabular-nums desk:flex-row desk:flex-wrap desk:gap-x-2">
      <span className="font-semibold">{words}</span>{" "}
      {detail && <span className="text-muted">{detail}</span>}
    </p>
  );
}
