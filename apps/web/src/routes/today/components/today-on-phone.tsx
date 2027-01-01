import { YourDay } from "@/features/day-plan/components/your-day.tsx";
import { Restaurants } from "@/features/dining/components/restaurants-card.tsx";
import { ShowTimes } from "@/features/entertainment/components/show-times.tsx";
import { ParkTimes } from "@/features/resort/components/day-cards.tsx";
import { Stack } from "@/shared/components/ui/layout.tsx";
import { useSectionInView } from "@/shared/hooks/section-in-view.ts";
import { publishHeight } from "@/shared/utils/publish-height.ts";
import { useTodaySummary } from "../utils/today-summary.ts";
import { type Part, PartLink, partLooks } from "./today-parts.tsx";

const parts: Part[] = ["shows", "restaurants"];
const publishBarHeight = publishHeight("--pinned-bar-height");

export function TodayOnPhone() {
  return (
    <Stack>
      <JumpBar />
      <YourDay />
      <ParkTimes />
      <div id="shows" className="below-pinned-bar">
        <ShowTimes />
      </div>
      <div id="restaurants" className="below-pinned-bar">
        <Restaurants />
      </div>
    </Stack>
  );
}

function JumpBar() {
  const summary = useTodaySummary();
  const current = useSectionInView(parts);
  return (
    <nav aria-label="On this page" ref={publishBarHeight} className="pinned-bar">
      <ul className="flex flex-wrap gap-1 rounded-[29px] border border-line bg-surface p-[5px] shadow-lg">
        {parts.map((part) => {
          const { name, icon: Icon } = partLooks[part];
          return (
            <li key={part} className="min-w-max flex-1">
              <PartLink
                part={part}
                isCurrent={current === part}
                className="min-h-[46px] justify-center gap-1.5 rounded-[23px] px-1 py-1"
              >
                <Icon aria-hidden="true" size={20} className="shrink-0" />
                <span className="min-w-[6rem] leading-tight">
                  <span className="block font-bold">{name}</span>{" "}
                  <span className="block text-xs tabular-nums">{summary[part]}</span>
                </span>
              </PartLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
