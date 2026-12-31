import { formatDay, formatParisTime, minutesBetween, parisDate } from "@planner/planning-engine";
import { Clock, Flag, Utensils } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { parkByFeedId } from "../data/ride-feed.ts";
import { useCurrentTime } from "../state/clock.ts";
import {
  bookingProgress,
  type DayShow,
  describeHours,
  evenGap,
  hoursOn,
  howSoon,
  parkHoursFor,
  showsOnDay,
} from "../state/day-times.ts";
import type { Performance } from "../state/performances.ts";
import { resortLive } from "../state/resort-live.ts";
import { showSchedules } from "../state/show-schedules.ts";
import { type Booking, bookingsOn } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Button } from "../ui/controls.tsx";
import { FireworkIcon } from "../ui/firework-icon.ts";
import { formatDuration } from "../ui/format.ts";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";
import { ShowName } from "../ui/show-name.tsx";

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
        className="inline-flex min-h-[44px] items-center text-accent underline underline-offset-4"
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

export function ShowTimes({
  day: picked,
  wide = false,
  first,
}: {
  day?: string;
  wide?: boolean;
  first?: number | undefined;
}) {
  const { now, today, day, label } = useDay(picked);
  return (
    <Section title="Show times" icon={Flag} action={label}>
      {day === today ? (
        <TodaysShows wide={wide} first={first} />
      ) : (
        <FutureShows day={day} now={now} />
      )}
    </Section>
  );
}

type DayProps = { day: string; now: string };

export function useTodaysShows() {
  const { now, today } = useDay();
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  return { status: live.status, performances, day: today, now };
}

function TodaysShows({ wide = false, first }: { wide?: boolean; first?: number | undefined }) {
  const { status, ...shows } = useTodaysShows();
  if (status === "checking") return <CheckingShows wide={wide} />;
  return (
    <ShowList
      {...shows}
      wide={wide}
      first={first}
      none="Today's show times are not available right now."
    />
  );
}

function FutureShows({ day, now }: DayProps) {
  const schedules = useSyncExternalStore(showSchedules.subscribe, showSchedules.current);
  if (schedules.status === "checking") return <CheckingShows />;
  if (schedules.status === "unknown")
    return <p className="text-muted">Show times are not available right now.</p>;
  const { performances, missingNames } = schedules;
  return (
    <>
      <ShowList
        performances={performances}
        day={day}
        now={now}
        none="No show times published for this day yet. Look again nearer the day."
        note="Planned times. More shows may be added, and times can change."
      />
      {missingNames.length > 0 && (
        <p className="mt-2 text-muted text-sm">Could not check: {missingNames.join(", ")}.</p>
      )}
    </>
  );
}

function CheckingShows({ wide = false }: { wide?: boolean }) {
  return (
    <p className={`${wide ? "min-h-[46rem]" : "min-h-[24rem]"} text-muted`}>Checking show times</p>
  );
}

function ShowList({
  performances,
  day,
  now,
  none,
  note,
  wide = false,
  first,
}: DayProps & {
  performances: Performance[];
  none: string;
  note?: string;
  wide?: boolean;
  first?: number | undefined;
}) {
  const [showsAll, setShowsAll] = useState(false);
  const { upcoming, finished } = showsOnDay(performances, day, now);
  if (upcoming.length === 0 && finished === 0) return <p className="text-muted">{none}</p>;
  const half = Math.ceil(upcoming.length / 2);
  const row = (show: DayShow) => (
    <ShowRow key={`${show.code} ${show.name}`} show={show} now={now} />
  );
  return (
    <>
      {upcoming.length === 0 && <p className="text-muted">Nothing more today.</p>}
      {wide && upcoming.length > 1 ? (
        <div className="@container">
          <div className="grid items-start gap-x-12 @min-[40rem]:grid-cols-2">
            <SplitList>{upcoming.slice(0, half).map(row)}</SplitList>
            <div className="border-line border-t @min-[40rem]:border-t-0">
              <SplitList>{upcoming.slice(half).map(row)}</SplitList>
            </div>
          </div>
        </div>
      ) : (
        <SplitList>{upcoming.slice(0, showsAll ? undefined : first).map(row)}</SplitList>
      )}
      {first !== undefined && upcoming.length > first && (
        <div className="grid border-line border-t pt-3">
          <Button onClick={() => setShowsAll(!showsAll)}>
            {showsAll ? `Show the next ${first} only` : `See all ${upcoming.length} shows`}
          </Button>
        </div>
      )}
      {finished > 0 && (showsAll || first === undefined) && (
        <p className="border-line border-t pt-2.5 text-muted text-sm">
          {finished} finished earlier today.
        </p>
      )}
      {note && <p className="mt-2 text-muted text-sm">{note}</p>}
    </>
  );
}

function ShowRow({ show, now }: { show: DayShow; now: string }) {
  return (
    <SplitRow
      aside={
        <>
          <p className="font-bold tabular-nums">{formatParisTime(show.next)}</p>
          {parisDate(show.next) === parisDate(now) && (
            <p className="text-muted text-sm">{howSoon(show.next, now)}</p>
          )}
        </>
      }
      below={show.later.length > 0 && <LaterTimes show={show} />}
    >
      <ShowName code={show.code} name={show.name} />
      <p className="text-muted text-sm">
        {show.kind === "fireworks" && (
          <span className="font-semibold text-ink">
            <FireworkIcon aria-hidden="true" size={16} className="mr-1 inline" />
            Fireworks,{" "}
          </span>
        )}
        {show.park ?? "Park unknown"}
      </p>
    </SplitRow>
  );
}

function LaterTimes({ show: { next, later } }: { show: DayShow }) {
  const gap = evenGap([next, ...later]);
  const last = later.at(-1);
  return (
    <p className="text-muted text-sm tabular-nums">
      {gap && last
        ? `Then every ${formatDuration(gap)} until ${formatParisTime(last)}`
        : `Then ${later.map(formatParisTime).join(", ")}`}
    </p>
  );
}
