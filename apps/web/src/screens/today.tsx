import { formatDay } from "@planner/planning-engine";
import { useToday } from "../state/clock.ts";
import { useWideScreen } from "../state/wide-screen.ts";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { TodayOnDesktop } from "./today-on-desktop.tsx";
import { TodayOnPhone } from "./today-on-phone.tsx";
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
