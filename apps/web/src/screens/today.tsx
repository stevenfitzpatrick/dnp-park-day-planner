import { formatDay } from "@planner/planning-engine";
import { sampleRestaurants } from "@planner/planning-engine/fixtures";
import { useTrip } from "../state/trip-context.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, SplitList, SplitRow } from "../ui/layout.tsx";
import { StatusBadge } from "../ui/status.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";
import { DayPicker } from "./trip/day-picker.tsx";

export function TodayScreen() {
  const { trip, snapshot } = useTrip();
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
      <PageTitle title="Today">{trip.stage === "own" && formatDay(trip.day)}</PageTitle>
      <PageBody>
        {trip.stage === "own" && (
          <div className="max-w-[28rem] space-y-2">
            <DayPicker />
          </div>
        )}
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
        <SplitList>
          {places.map((place) => (
            <SplitRow key={place.id} aside={<StatusBadge status={place.status} />}>
              <p className="font-semibold">{place.name}</p>
              <p className="text-muted text-sm">{areaName(place.areaId)}</p>
            </SplitRow>
          ))}
        </SplitList>
      )}
    </Section>
  );
}
