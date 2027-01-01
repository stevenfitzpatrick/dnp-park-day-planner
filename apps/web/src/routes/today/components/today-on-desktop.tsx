import { Clock } from "lucide-react";
import type { ReactNode } from "react";
import { YourDay } from "@/features/day-plan/components/your-day.tsx";
import { Restaurants } from "@/features/dining/components/restaurants-card.tsx";
import { ShowTimes } from "@/features/entertainment/components/show-times.tsx";
import { EarlyAccess, ParkHoursToday, parks } from "@/features/resort/components/day-cards.tsx";
import { Stack } from "@/shared/components/ui/layout.tsx";
import { useSectionInView } from "@/shared/hooks/section-in-view.ts";
import { useTodaySummary } from "../utils/today-summary.ts";
import { type Part, PartLink, partLooks } from "./today-parts.tsx";

const parts: Part[] = ["shows", "restaurants"];

const content: Record<Part, ReactNode> = {
  shows: <ShowTimes wide />,
  restaurants: <Restaurants />,
};

export function TodayOnDesktop() {
  return (
    <Stack>
      <ParkTimesStrip />
      <YourDay wide />
      <div className="grid grid-cols-[minmax(13rem,1fr)_minmax(0,4fr)] items-start gap-6">
        <SideMenu />
        <Stack>
          {parts.map((part) => (
            <div key={part} id={part} className="scroll-mt-[96px]">
              {content[part]}
            </div>
          ))}
        </Stack>
      </div>
    </Stack>
  );
}

function SideMenu() {
  const summary = useTodaySummary();
  const current = useSectionInView(parts);
  return (
    <nav
      aria-label="On this page"
      className="tall:sticky tall:top-[96px] rounded-3xl border border-line bg-surface p-1.5"
    >
      <ul className="space-y-1">
        {parts.map((part) => {
          const { name, icon: Icon } = partLooks[part];
          return (
            <li key={part}>
              <PartLink
                part={part}
                isCurrent={current === part}
                className="min-h-[56px] min-w-0 gap-3 rounded-[17px] px-4 py-2 hover:bg-paper"
              >
                <Icon aria-hidden="true" size={22} className="shrink-0" />
                <span className="min-w-0">
                  <span className="block font-bold text-lg leading-snug">{name}</span>{" "}
                  <span className="block text-sm tabular-nums">{summary[part]}</span>
                </span>
              </PartLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ParkTimesStrip() {
  return (
    <section className="@container rounded-3xl border border-line bg-surface px-card py-4">
      <div className="grid items-center gap-x-8 gap-y-3 @min-[56rem]:grid-cols-[auto_1fr_1fr]">
        <h2 className="flex items-center gap-2 font-bold text-title text-xl">
          <Clock aria-hidden="true" size={22} className="shrink-0" />
          Park times
        </h2>
        {parks.map(({ id, name }) => (
          <div
            key={id}
            className="flex flex-wrap items-start justify-between gap-x-4 border-line @max-[56rem]:border-t @min-[56rem]:border-l @max-[56rem]:pt-3 @min-[56rem]:pl-8"
          >
            <div>
              <p className="font-semibold">{name}</p>
              <EarlyAccess parkId={id} />
            </div>
            <div className="min-h-11 @min-[24rem]:text-right">
              <ParkHoursToday parkId={id} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
