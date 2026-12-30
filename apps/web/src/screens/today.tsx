import { formatDay } from "@planner/planning-engine";
import { useToday } from "../state/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Stack } from "../ui/layout.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";
import { Restaurants } from "./restaurants-card.tsx";
import { ParkToday } from "./trip/park-choice.tsx";

export function TodayScreen() {
  const today = useToday();
  const { trip } = useTrip();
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
            {trip.stage === "own" && <Bookings />}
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
