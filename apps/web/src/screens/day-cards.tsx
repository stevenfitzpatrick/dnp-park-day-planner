import { formatDay, formatParisTime, minutesBetween, parisDate } from "@planner/planning-engine";
import { Clock, Utensils } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { parkByFeedId } from "../data/ride-feed.ts";
import { useCurrentTime } from "../state/clock.ts";
import {
  bookingProgress,
  describeHours,
  hoursOn,
  howSoon,
  parkHoursFor,
} from "../state/day-times.ts";
import { resortLive } from "../state/resort-live.ts";
import { type Booking, bookingsOn } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { formatDuration } from "../ui/format.ts";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";

export const parks = [...parkByFeedId.values()];

export function useDay(picked?: string) {
  const { trip } = useTrip();
  const now = useCurrentTime();
  const today = parisDate(now);
  const day = picked ?? today;
  const label = (
    <p className="px-2 py-2 text-muted text-sm">{day === today ? "Today" : formatDay(day)}</p>
  );
  return { trip, now, today, day, label };
}

export function ParkTimes({ day: picked }: { day?: string }) {
  const { label } = useDay(picked);
  return (
    <Section title="Park times" icon={Clock} action={label}>
      <SplitList>
        {parks.map(({ id, name }) => (
          <SplitRow key={id} aside={<ParkHoursOnDay parkId={id} day={picked} />}>
            <p className="font-semibold">{name}</p>
            <EarlyAccess parkId={id} day={picked} />
          </SplitRow>
        ))}
      </SplitList>
    </Section>
  );
}

function useHoursOnDay(parkId: string, picked?: string) {
  const { trip, now, today, day } = useDay(picked);
  const store = parkHoursFor(day, today);
  const feed = useSyncExternalStore(store.subscribe, store.current);
  const schedule =
    feed.status === "known" ? feed.parks.find(({ park }) => park.id === parkId) : undefined;
  return {
    trip,
    now,
    status: feed.status,
    isAhead: day > today,
    hours: schedule && hoursOn(schedule, day),
  };
}

type ParkOnDay = { parkId: string; day?: string | undefined };

export function ParkHoursOnDay({ parkId, day }: ParkOnDay) {
  const { now, status, isAhead, hours } = useHoursOnDay(parkId, day);
  if (hours)
    return (
      <TwoLines detail={describeHours(hours, now)}>
        {formatParisTime(hours.opensAt)} to {formatParisTime(hours.closesAt)}
      </TwoLines>
    );
  if (status === "checking") return <TwoLines detail="One moment">Checking</TwoLines>;
  if (status === "known" && isAhead)
    return <TwoLines detail="Look again nearer the day">Not published yet</TwoLines>;
  return <TwoLines detail="Not available right now">Hours unknown</TwoLines>;
}

export function EarlyAccess({ parkId, day }: ParkOnDay) {
  const { trip, hours } = useHoursOnDay(parkId, day);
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

export function Bookings() {
  const { trip, now, day, label } = useDay();
  const { snapshot } = useTrip();
  const bookings = bookingsOn(trip, day).toSorted((a, b) => minutesBetween(b.startsAt, a.startsAt));
  const areaName = (id: string) => snapshot.areas.find((area) => area.id === id)?.name;
  return (
    <Section title="Your bookings" icon={Utensils} action={label}>
      {bookings.length === 0 && <p className="text-muted">Nothing booked for today.</p>}
      <SplitList>
        {bookings.map((booking) => (
          <SplitRow
            key={booking.id}
            aside={
              snapshot.completedCommitmentIds.includes(booking.id) ? (
                <Badge tone="neutral">Done</Badge>
              ) : (
                <BookingTime booking={booking} now={now} />
              )
            }
          >
            <p className="font-semibold first-letter:uppercase">{booking.title}</p>
            <p className="text-muted text-sm">
              {formatParisTime(booking.startsAt)}, {areaName(booking.areaId)}
            </p>
          </SplitRow>
        ))}
      </SplitList>
      <Link
        viewTransition
        to="/trip#bookings"
        className="-mx-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-accent underline underline-offset-4"
      >
        Add or change bookings
      </Link>
    </Section>
  );
}

function BookingTime({ booking, now }: { booking: Booking; now: string }) {
  switch (bookingProgress(booking, now)) {
    case "ahead":
      return <span className="font-bold tabular-nums">{howSoon(booking.startsAt, now)}</span>;
    case "started":
      return (
        <Badge tone="bad">
          Started {formatDuration(minutesBetween(booking.startsAt, now))} ago
        </Badge>
      );
    case "over":
      return <Badge tone="neutral">Time has passed</Badge>;
  }
}

export function useTodaysShows() {
  const { now, today } = useDay();
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  return { status: live.status, performances, day: today, now };
}
