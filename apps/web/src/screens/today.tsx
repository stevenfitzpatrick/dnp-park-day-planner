import { formatDay } from "@planner/planning-engine";
import { type ComponentType, useState } from "react";
import { useToday } from "../state/clock.ts";
import { loadTodayLayout, saveTodayLayout } from "../state/storage.ts";
import { useTrip } from "../state/trip-context.tsx";
import { useWideScreen } from "../state/wide-screen.ts";
import { ToggleChoice } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Stack } from "../ui/layout.tsx";
import { Bookings, ParkTimes, ShowTimes } from "./day-cards.tsx";
import { Restaurants } from "./restaurants-card.tsx";
import {
  DayTimeline,
  ParkColumns,
  ShowsOnTheLeft,
  SideMenu,
  TabsLayout,
} from "./today-layouts.tsx";
import { ParkToday } from "./trip/park-choice.tsx";

type LayoutId = "current" | "left" | "tabs" | "side" | "parks" | "timeline";
const layouts: { id: LayoutId; name: string; Layout: ComponentType }[] = [
  { id: "current", name: "As it is now", Layout: CurrentLayout },
  { id: "left", name: "1. Shows on the left", Layout: ShowsOnTheLeft },
  { id: "tabs", name: "2. Tabs", Layout: TabsLayout },
  { id: "side", name: "3. Side menu", Layout: SideMenu },
  { id: "parks", name: "4. One column per park", Layout: ParkColumns },
  { id: "timeline", name: "5. Day timeline", Layout: DayTimeline },
];
const isLive = import.meta.env.VERCEL_ENV === "production";

export function TodayScreen() {
  const today = useToday();
  const isTryingLayouts = useWideScreen() && !isLive;
  return (
    <>
      <PageTitle title="Today">{formatDay(today)}</PageTitle>
      <PageBody>
        <div className="max-w-[28rem] empty:hidden">
          <ParkToday />
        </div>
        {isTryingLayouts ? <LayoutPreview /> : <CurrentLayout />}
      </PageBody>{" "}
    </>
  );
}

function LayoutPreview() {
  const [picked, setPicked] = useState(loadTodayLayout);
  const { id, Layout } = layouts.find((layout) => layout.id === picked) ?? {
    id: "current" as const,
    Layout: CurrentLayout,
  };
  return (
    <>
      <div className="rounded-3xl border border-field border-dashed p-4">
        <ToggleChoice
          label="Try a layout (preview only)"
          showLabel
          options={layouts}
          value={id}
          onChange={(next) => {
            setPicked(next);
            saveTodayLayout(next);
          }}
        />
      </div>
      <Layout />
    </>
  );
}

function CurrentLayout() {
  const { trip } = useTrip();
  return (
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
  );
}
