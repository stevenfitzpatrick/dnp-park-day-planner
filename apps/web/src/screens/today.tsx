import { sampleRestaurants } from "@planner/planning-engine/fixtures";
import { useTrip } from "../state/trip-context.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { row, Section } from "../ui/layout.tsx";
import { StatusBadge } from "../ui/status.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";

export function TodayScreen() {
  const { snapshot } = useTrip();
  const areaName = (id: string) => snapshot.areas.find((a) => a.id === id)?.name;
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
      <PageBody>
        <div className="grid gap-4 desk:grid-cols-2 desk:gap-6">
          <ParkTimes />

          <Bookings />
        </div>
        <div className="grid gap-4 desk:grid-cols-2 desk:gap-6 desk:lg:grid-cols-3">
          <ShowTimes />

          <ClosureList title="Rides not running" places={notOpen(rides)} areaName={areaName} />
          <div className="grid desk:col-span-2 desk:lg:col-span-1">
            <ClosureList
              title="Restaurants not open"
              places={notOpen(sampleRestaurants)}
              areaName={areaName}
            />
          </div>
        </div>
      </PageBody>{" "}
    </>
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
