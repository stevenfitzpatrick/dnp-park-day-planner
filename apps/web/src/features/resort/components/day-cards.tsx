import { formatParisTime, parisDate } from "@planner/planning-engine";
import { Clock } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { parkByFeedId } from "@/services/themeparks/catalog/ride-feed.ts";
import { describeHours, hoursOn } from "@/services/themeparks/day-times.ts";
import { parkHours } from "@/services/themeparks/park-hours.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { Section, SplitList, SplitRow } from "@/shared/components/ui/layout.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";

export const parks = [...parkByFeedId.values()];

export function useDay() {
  const { trip } = useTrip();
  const now = useCurrentTime();
  const today = parisDate(now);
  const label = <p className="px-2 py-2 text-muted text-sm">Today</p>;
  return { trip, now, today, label };
}

export function ParkTimes() {
  const { label } = useDay();
  return (
    <Section title="Park times" icon={Clock} action={label}>
      <SplitList>
        {parks.map(({ id, name }) => (
          <SplitRow key={id} aside={<ParkHoursToday parkId={id} />}>
            <p className="font-semibold">{name}</p>
            <EarlyAccess parkId={id} />
          </SplitRow>
        ))}
      </SplitList>
    </Section>
  );
}

function useHoursToday(parkId: string) {
  const { trip, now, today } = useDay();
  const feed = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const schedule =
    feed.status === "known" ? feed.parks.find(({ park }) => park.id === parkId) : undefined;
  return {
    trip,
    now,
    status: feed.status,
    hours: schedule && hoursOn(schedule, today),
  };
}

export function ParkHoursToday({ parkId }: { parkId: string }) {
  const { now, status, hours } = useHoursToday(parkId);
  if (hours)
    return (
      <TwoLines detail={describeHours(hours, now)}>
        {formatParisTime(hours.opensAt)} to {formatParisTime(hours.closesAt)}
      </TwoLines>
    );
  if (status === "checking") return <TwoLines detail="One moment">Checking</TwoLines>;
  return <TwoLines detail="Not available right now">Hours unknown</TwoLines>;
}

export function EarlyAccess({ parkId }: { parkId: string }) {
  const { trip, hours } = useHoursToday(parkId);
  if (!hours?.earlyEntryFrom || trip.plan.stay.extraMagicTime === false) return null;
  return (
    <p className="text-muted text-sm">Early access from {formatParisTime(hours.earlyEntryFrom)}</p>
  );
}

function TwoLines({ detail, children }: { detail: string; children: ReactNode }) {
  return (
    <>
      <p className="font-bold tabular-nums">{children}</p>
      <p className="text-muted text-sm">{detail}</p>
    </>
  );
}

export function useTodaysShows() {
  const { now, today } = useDay();
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  return { status: live.status, performances, day: today, now };
}
