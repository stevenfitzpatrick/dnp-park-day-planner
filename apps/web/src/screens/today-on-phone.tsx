import { useSectionInView } from "../state/section-in-view.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Stack } from "../ui/layout.tsx";
import { publishHeight } from "../ui/publish-height.ts";
import { Bookings, ParkTimes } from "./day-cards.tsx";
import { Restaurants } from "./restaurants-card.tsx";
import { ShowTimes } from "./show-times.tsx";
import { type Part, PartLink, partLooks } from "./today-parts.tsx";
import { useTodaySummary } from "./today-summary.ts";

const parts: Part[] = ["shows", "restaurants"];
const publishBarHeight = publishHeight("--pinned-bar-height");

export function TodayOnPhone() {
  const { trip } = useTrip();
  return (
    <Stack>
      <JumpBar />
      <ParkTimes />
      {trip.stage === "own" && <Bookings />}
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
                  <span className="block text-xs">{summary[part]}</span>
                </span>
              </PartLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
