import { CalendarCheck, Clock, Flag, Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { jumpToSection, useSectionInView } from "../state/section-in-view.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Stack } from "../ui/layout.tsx";
import { Bookings, EarlyAccess, ParkHoursOnDay, parks, ShowTimes } from "./day-cards.tsx";
import { Restaurants } from "./restaurants-card.tsx";
import { useTodaySummary } from "./today-summary.ts";

type Part = "shows" | "bookings" | "restaurants";
const partLooks = {
  shows: { name: "Shows", icon: Flag },
  bookings: { name: "Your bookings", icon: CalendarCheck },
  restaurants: { name: "Restaurants", icon: Utensils },
};
const withTrip: Part[] = ["shows", "bookings", "restaurants"];
const withoutTrip = withTrip.filter((part) => part !== "bookings");

const content: Record<Part, ReactNode> = {
  shows: <ShowTimes wide />,
  bookings: <Bookings />,
  restaurants: <Restaurants />,
};

export function TodayOnDesktop() {
  const parts = useTrip().trip.stage === "own" ? withTrip : withoutTrip;
  return (
    <Stack>
      <ParkTimesStrip />
      <div className="grid grid-cols-[minmax(13rem,1fr)_minmax(0,4fr)] items-start gap-6">
        <SideMenu parts={parts} />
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

function SideMenu({ parts }: { parts: Part[] }) {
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
              <a
                href={`#${part}`}
                aria-current={current === part ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  jumpToSection(part);
                }}
                className="flex min-h-[56px] min-w-0 items-center gap-3 rounded-[18px] px-4 py-2 text-accent hover:bg-paper aria-[current=location]:bg-accent aria-[current=location]:bg-linear-to-r aria-[current=location]:from-accent aria-[current=location]:to-accent-end aria-[current=location]:text-on-accent aria-[current=location]:ring-on-fill"
              >
                <Icon aria-hidden="true" size={22} className="shrink-0" />
                <span className="min-w-0">
                  <span className="block font-bold text-lg leading-snug">{name}</span>{" "}
                  <span className="block text-sm">{summary[part]}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ParkTimesStrip() {
  return (
    <section className="@container rounded-3xl border border-line bg-surface px-[24px] py-4">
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
              <ParkHoursOnDay parkId={id} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
