import { formatDay } from "@planner/planning-engine";
import { useToday } from "../state/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { useWideScreen } from "../state/wide-screen.ts";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Stack } from "../ui/layout.tsx";
import { Bookings, ParkTimes } from "./day-cards.tsx";
import { Restaurants } from "./restaurants-card.tsx";
import { ShowLooks } from "./show-looks.tsx";
import { TodayOnDesktop } from "./today-on-desktop.tsx";
import { ParkToday } from "./trip/park-choice.tsx";

export function TodayScreen() {
  const today = useToday();
  const isWide = useWideScreen();
  return (
    <>
      <PageTitle title="Today">{formatDay(today)}</PageTitle>
      <PageBody>
        <div className="max-w-[28rem] empty:hidden">
          <ParkToday />
        </div>
        {isWide ? <TodayOnDesktop /> : <TodayOnPhone />}
      </PageBody>{" "}
    </>
  );
}

function TodayOnPhone() {
  const { trip } = useTrip();
  return (
    <Stack>
      <ParkTimes />
      {trip.stage === "own" && <Bookings />}
      <ShowLooks />
      <Restaurants />
    </Stack>
  );
}
