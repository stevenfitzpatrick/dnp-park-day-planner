import { formatDay } from "@planner/planning-engine";
import { useTrip } from "../state/trip-context.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Stack } from "../ui/layout.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";
import { Restaurants } from "./restaurants-card.tsx";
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
        <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
          <Stack>
            <ParkTimes />
            <Bookings />
          </Stack>
          <Stack>
            <Restaurants />
            <ShowTimes />
          </Stack>
        </div>
      </PageBody>{" "}
    </>
  );
}
