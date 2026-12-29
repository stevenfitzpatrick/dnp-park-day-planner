import { formatParisTime, minutesBetween, type Park } from "@planner/planning-engine";
import { sampleRestaurants, sampleShows } from "@planner/planning-engine/fixtures";
import { useTrip } from "../state/trip-context.tsx";
import { formatDuration } from "../ui/format.ts";
import { Badge, PageTitle, Section } from "../ui/layout.tsx";
import { StatusBadge } from "../ui/status.tsx";

const row =
  "flex flex-wrap items-center justify-between gap-x-3 border-line border-t py-2.5 first:border-t-0 [&>:last-child]:ml-auto";

export function TodayScreen() {
  const { snapshot } = useTrip();
  const areaName = (id: string) => snapshot.areas.find((a) => a.id === id)?.name;
  const until = (instant: string) => minutesBetween(snapshot.now, instant);

  const bookings = snapshot.commitments.toSorted((a, b) => until(a.startsAt) - until(b.startsAt));
  const shows = sampleShows.map((show) => ({
    ...show,
    upcoming: show.startTimes.filter((time) => until(time) >= 0),
  }));
  const rides = snapshot.activities.map((a) => ({
    id: a.id,
    name: a.name,
    areaId: a.areaId,
    status: snapshot.conditions[a.id]?.status ?? ("unknown" as const),
  }));
  const notOpen = (places: typeof rides) => places.filter((p) => p.status !== "open");

  return (
    <>
      <PageTitle title="Today" />
      <div className="grid gap-4 desk:grid-cols-2 desk:gap-6">
        <Section title="Park times">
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

        <Section title="Your bookings">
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
      </div>
      <div className="grid gap-4 desk:grid-cols-2 desk:gap-6 desk:lg:grid-cols-3">
        <Section title="Show times">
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

        <ClosureList title="Rides not running" places={notOpen(rides)} areaName={areaName} />
        <div className="grid desk:col-span-2 desk:lg:col-span-1">
          <ClosureList
            title="Restaurants not open"
            places={notOpen(sampleRestaurants)}
            areaName={areaName}
          />
        </div>
      </div>
    </>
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

function ClosureList({
  title,
  places,
  areaName,
}: {
  title: string;
  places: {
    id: string;
    name: string;
    areaId: string;
    status: "open" | "closed" | "down" | "unknown";
  }[];
  areaName: (id: string) => string | undefined;
}) {
  return (
    <Section title={title}>
      {places.length === 0 ? (
        <p className="text-muted">Everything is reported open.</p>
      ) : (
        <ul>
          {places.map((place) => (
            <li key={place.id} className={row}>
              <div>
                <p className="font-semibold">{place.name}</p>
                <p className="text-muted text-sm">{areaName(place.areaId)}</p>
              </div>
              <StatusBadge status={place.status} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
