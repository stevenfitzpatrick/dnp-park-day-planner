import { formatDay } from "@planner/planning-engine";
import { PageBody, PageTitle } from "@/app/layout/hero.tsx";
import { ParkToday } from "@/features/trips/components/park-choice.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useWideScreen } from "@/shared/hooks/use-wide-screen.ts";
import { TodayOnDesktop } from "./components/today-on-desktop.tsx";
import { TodayOnPhone } from "./components/today-on-phone.tsx";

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
