import { formatDay } from "@planner/planning-engine";
import { sampleRestaurants } from "@planner/planning-engine/fixtures";
import { useTrip } from "../state/trip-context.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, SplitList, SplitRow, Stack } from "../ui/layout.tsx";
import { StatusBadge } from "../ui/status.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";
import { QueueTimes } from "./queue-times.tsx";
import { DayPicker } from "./trip/day-picker.tsx";

export function TodayScreen() {
  const { trip } = useTrip();
  return (
    <>
      <PageTitle title="Today">{trip.stage === "own" && formatDay(trip.day)}</PageTitle>
      <PageBody>
        {trip.stage === "own" && (
          <div className="max-w-[28rem] space-y-2">
            <DayPicker />
          </div>
        )}
        <div className="grid items-start gap-4 desk:grid-cols-2 desk:grid-rows-[auto_1fr] desk:gap-6">
          <Stack>
            <ParkTimes />
            <Bookings />
          </Stack>
          <div className="min-w-0 desk:row-span-2">
            <QueueTimes />
          </div>
          <Stack>
            <ShowTimes />
            <RestaurantsNotOpen />
          </Stack>
        </div>
      </PageBody>{" "}
    </>
  );
}

function RestaurantsNotOpen() {
  const { snapshot } = useTrip();
  const areaName = (id: string) => snapshot.areas.find((a) => a.id === id)?.name;
  const restaurants = sampleRestaurants.filter(({ status }) => status !== "open");
  return (
    <Section title="Restaurants not open">
      {restaurants.length === 0 ? (
        <p className="text-muted">Everything is reported open.</p>
      ) : (
        <SplitList>
          {restaurants.map(({ id, name, areaId, status }) => (
            <SplitRow key={id} aside={<StatusBadge status={status} />}>
              <p className="font-semibold">{name}</p>
              <p className="text-muted text-sm">{areaName(areaId)}</p>
            </SplitRow>
          ))}
        </SplitList>
      )}
    </Section>
  );
}
