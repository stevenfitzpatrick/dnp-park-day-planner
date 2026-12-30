import { formatDay, formatParisTime, minutesBetween, parisDate } from "@planner/planning-engine";
import { Clock, Flag, Utensils } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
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
  shownDay,
  showsOnDay,
} from "../state/day-times.ts";
import type { Performance } from "../state/performances.ts";
import { resortLive } from "../state/resort-live.ts";
import { showSchedules } from "../state/show-schedules.ts";
import { type Booking, bookingsOn } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { FireworkIcon } from "../ui/firework-icon.ts";
import { formatDuration } from "../ui/format.ts";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";
import { ShowName } from "../ui/show-name.tsx";

const parks = [...parkByFeedId.values()];

export function useDay() {
  const { trip } = useTrip();
  const now = useCurrentTime();
  const today = parisDate(now);
  const day = shownDay(trip, now);
  const label = (
    <p className="px-2 py-2 text-muted text-sm">{day === today ? "Today" : formatDay(day)}</p>
  );
  return { trip, now, today, day, label };
}

export function ParkTimes() {
  const { trip, now, today, day, label } = useDay();
  const store = parkHoursFor(day, today);
  const feed = useSyncExternalStore(store.subscribe, store.current);
  return (
    <Section title="Park times" icon={Clock} action={label}>
      <SplitList>
        {parks.map(({ id, name }) => {
          const schedule =
            feed.status === "known" ? feed.parks.find(({ park }) => park.id === id) : undefined;
          const hours = schedule && hoursOn(schedule, day);
          const earlyEntryFrom =
            trip.plan.stay.extraMagicTime === false ? null : hours?.earlyEntryFrom;
          return (
            <SplitRow
              key={id}
              aside={
                hours ? (
                  <TwoLines detail={describeHours(hours, now)}>
                    {formatParisTime(hours.opensAt)} to {formatParisTime(hours.closesAt)}
                  </TwoLines>
                ) : feed.status === "checking" ? (
                  <TwoLines detail="One moment">Checking</TwoLines>
                ) : feed.status === "known" && day > today ? (
                  <TwoLines detail="Look again nearer the day">Not published yet</TwoLines>
                ) : (
                  <TwoLines detail="Not available right now">Hours unknown</TwoLines>
                )
              }
            >
              <p className="font-semibold">{name}</p>
              {earlyEntryFrom && (
                <p className="text-muted text-sm">
                  Early access from {formatParisTime(earlyEntryFrom)}
                </p>
              )}
            </SplitRow>
          );
        })}
      </SplitList>
    </Section>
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
      {bookings.length === 0 && <p className="text-muted">Nothing booked for this day.</p>}
      {bookings.length > 0 && trip.stage !== "own" && (
        <p className="text-muted text-sm">Examples from the sample trip, not real bookings.</p>
      )}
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
        to="/trip"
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

export function ShowTimes() {
  const { now, today, day, label } = useDay();
  return (
    <Section title="Show times" icon={Flag} action={label}>
      {day < today ? (
        <p className="text-muted">This day has passed.</p>
      ) : day === today ? (
        <TodaysShows day={day} now={now} />
      ) : (
        <FutureShows day={day} now={now} />
      )}
    </Section>
  );
}

type DayProps = { day: string; now: string };

function TodaysShows({ day, now }: DayProps) {
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  if (live.status === "checking") return <CheckingShows />;
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  return (
    <ShowList
      performances={performances}
      day={day}
      now={now}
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

function CheckingShows() {
  return <p className="min-h-[24rem] text-muted">Checking show times</p>;
}

function ShowList({
  performances,
  day,
  now,
  none,
  note,
}: DayProps & { performances: Performance[]; none: string; note?: string }) {
  const { upcoming, finished } = showsOnDay(performances, day, now);
  if (upcoming.length === 0 && finished === 0) return <p className="text-muted">{none}</p>;
  return (
    <>
      {upcoming.length === 0 && <p className="text-muted">Nothing more today.</p>}
      <SplitList>
        {upcoming.map((show) => (
          <SplitRow
            key={`${show.code} ${show.name}`}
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
        ))}
      </SplitList>
      {finished > 0 && (
        <p className="border-line border-t pt-2.5 text-muted text-sm">
          {finished} finished earlier today.
        </p>
      )}
      {note && <p className="mt-2 text-muted text-sm">{note}</p>}
    </>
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
