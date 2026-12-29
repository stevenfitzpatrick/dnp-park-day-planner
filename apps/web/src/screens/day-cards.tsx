import { formatParisTime, minutesBetween, type Park } from "@planner/planning-engine";
import { sampleShows } from "@planner/planning-engine/fixtures";
import { Clock, Flag, Utensils } from "lucide-react";
import { useTrip } from "../state/trip-context.tsx";
import { formatDuration } from "../ui/format.ts";
import { Badge, row, Section } from "../ui/layout.tsx";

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
      <ul>
        {snapshot.parks.map((park) => (
          <li key={park.id} className={row}>
            <div>
              <p className="font-semibold">{park.name}</p>
              {park.earlyAccessFrom && (
                <p className="text-muted text-sm">
                  Early access from {formatParisTime(park.earlyAccessFrom)}
                </p>
              )}
            </div>
            <ParkHours park={park} now={snapshot.now} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Bookings() {
  const { snapshot, areaName, until } = useDay();
  const bookings = snapshot.commitments.toSorted((a, b) => until(a.startsAt) - until(b.startsAt));
  return (
    <Section title="Your bookings" icon={Utensils}>
      <ul>
        {bookings.map((booking) => {
          const minutes = until(booking.startsAt);
          const done = snapshot.completedCommitmentIds.includes(booking.id);
          return (
            <li key={booking.id} className={row}>
              <div>
                <p className="font-semibold first-letter:uppercase">{booking.title}</p>
                <p className="text-muted text-sm">
                  {formatParisTime(booking.startsAt)}, {areaName(booking.areaId)}
                </p>
              </div>
              {done ? (
                <Badge tone="neutral">Done</Badge>
              ) : minutes < 0 ? (
                <Badge tone="bad">Started {formatDuration(-minutes)} ago</Badge>
              ) : (
                <span className="font-bold tabular-nums">in {formatDuration(minutes)}</span>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function ShowTimes() {
  const { areaName, until } = useDay();
  const shows = sampleShows.map((show) => ({
    ...show,
    upcoming: show.startTimes.filter((time) => until(time) >= 0),
  }));
  return (
    <Section title="Show times" icon={Flag}>
      <ul>
        {shows.map((show) => (
          <li key={show.id} className={row}>
            <div>
              <p className="font-semibold">{show.name}</p>
              <p className="text-muted text-sm">{areaName(show.areaId)}</p>
            </div>
            <span className="text-right tabular-nums">
              {show.upcoming.length > 0
                ? show.upcoming.map(formatParisTime).join(", ")
                : "No more today"}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ParkHours({ park, now }: { park: Park; now: string }) {
  if (!park.hours) return <Badge tone="neutral">Not published</Badge>;
  const { opensAt, closesAt } = park.hours;
  const toOpen = minutesBetween(now, opensAt);
  const toClose = minutesBetween(now, closesAt);
  return (
    <div className="text-right">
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
    </div>
  );
}
