import { formatDay } from "@planner/planning-engine";
import { sampleRestaurants } from "@planner/planning-engine/fixtures";
import { useToday } from "../state/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, SplitList, SplitRow, Stack } from "../ui/layout.tsx";
import { StatusBadge } from "../ui/status.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";
import { ParkToday } from "./trip/park-choice.tsx";

export function TodayScreen() {
  const today = useToday();
  return (
    <>
      <PageTitle title="Today">{formatDay(today)}</PageTitle>
      <PageBody>
        <div className="max-w-[28rem] empty:hidden">
          <ParkToday />
        </div>
        <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
          <Stack>
            <ParkTimes />
            <Bookings />
          </Stack>
          <Stack>
            <RestaurantsNotOpen />
            <ShowTimes />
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
