import { formatParisTime, minutesBetween, type Park } from "@planner/planning-engine";
import { Clock, Flag, Utensils } from "lucide-react";
import { Link } from "react-router";
import { showsOn } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { formatDuration } from "../ui/format.ts";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";

function useDay() {
  const { snapshot } = useTrip();
  return {
    snapshot,
    areaName: (id: string) => snapshot.areas.find((area) => area.id === id)?.name,
    until: (instant: string) => minutesBetween(snapshot.now, instant),
  };
}

export function ParkTimes() {
  const { snapshot } = useDay();
  return (
    <Section title="Park times" icon={Clock}>
      <SplitList>
        {snapshot.parks.map((park) => (
          <SplitRow key={park.id} aside={<ParkHours park={park} now={snapshot.now} />}>
            <p className="font-semibold">{park.name}</p>
            {park.earlyAccessFrom && (
              <p className="text-muted text-sm">
                Early access from {formatParisTime(park.earlyAccessFrom)}
              </p>
            )}
          </SplitRow>
        ))}
      </SplitList>
    </Section>
  );
}

export function Bookings() {
  const { snapshot, areaName, until } = useDay();
  const bookings = snapshot.commitments.toSorted((a, b) => until(a.startsAt) - until(b.startsAt));
  return (
    <Section title="Your bookings" icon={Utensils}>
      {bookings.length === 0 && <p className="text-muted">Nothing booked for this day.</p>}
      <SplitList>
        {bookings.map((booking) => {
          const minutes = until(booking.startsAt);
          const done = snapshot.completedCommitmentIds.includes(booking.id);
          return (
            <SplitRow
              key={booking.id}
              aside={
                done ? (
                  <Badge tone="neutral">Done</Badge>
                ) : minutes < 0 ? (
                  <Badge tone="bad">Started {formatDuration(-minutes)} ago</Badge>
                ) : (
                  <span className="font-bold tabular-nums">in {formatDuration(minutes)}</span>
                )
              }
            >
              <p className="font-semibold first-letter:uppercase">{booking.title}</p>
              <p className="text-muted text-sm">
                {formatParisTime(booking.startsAt)}, {areaName(booking.areaId)}
              </p>
            </SplitRow>
          );
        })}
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

export function ShowTimes() {
  const { trip } = useTrip();
  const { areaName, until } = useDay();
  const shows = showsOn(trip.day).map((show) => ({
    ...show,
    upcoming: show.startTimes.filter((time) => until(time) >= 0),
  }));
  return (
    <Section title="Show times" icon={Flag}>
      <SplitList>
        {shows.map((show) => (
          <SplitRow
            key={show.id}
            aside={
              <span className="tabular-nums">
                {show.upcoming.length > 0
                  ? show.upcoming.map(formatParisTime).join(", ")
                  : "No more today"}
              </span>
            }
          >
            <p className="font-semibold">{show.name}</p>
            <p className="text-muted text-sm">{areaName(show.areaId)}</p>
          </SplitRow>
        ))}
      </SplitList>
    </Section>
  );
}

function ParkHours({ park, now }: { park: Park; now: string }) {
  if (!park.hours) return <Badge tone="neutral">Not published</Badge>;
  const { opensAt, closesAt } = park.hours;
  const toOpen = minutesBetween(now, opensAt);
  const toClose = minutesBetween(now, closesAt);
  return (
    <>
      <p className="font-bold tabular-nums">
        {formatParisTime(opensAt)} to {formatParisTime(closesAt)}
      </p>
      <p className="text-muted text-sm">
        {toOpen > 0
          ? `Opens in ${formatDuration(toOpen)}`
          : toClose > 0
            ? `Closes in ${formatDuration(toClose)}`
            : "Closed for the day"}
      </p>
    </>
  );
}
