import { CalendarCheck, Clock, Flag, Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { jumpToSection, useSectionInView } from "../state/section-in-view.ts";
import { useTrip } from "../state/trip-context.tsx";
import { TopicName, TopicTabs, topicClass } from "../ui/controls.tsx";
import { Section, Stack } from "../ui/layout.tsx";
import {
  Bookings,
  CheckingShows,
  EarlyAccess,
  NO_SHOW_TIMES,
  ParkHoursOnDay,
  ParkTimes,
  parks,
  ShowList,
  ShowTimes,
  useDay,
  useTodaysShows,
} from "./day-cards.tsx";
import { OpeningHours, Restaurants } from "./restaurants-card.tsx";
import { ShowTimelineCard } from "./show-timeline.tsx";
import { useTodaySummary } from "./today-summary.ts";

const useHasTrip = () => useTrip().trip.stage === "own";

export function ParkTimesStrip() {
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

export function ShowsOnTheLeft() {
  const hasTrip = useHasTrip();
  return (
    <Stack>
      <ParkTimesStrip />
      <div className="grid grid-cols-2 items-start gap-6">
        <ShowTimes />
        <Stack>
          {hasTrip && <Bookings />}
          <Restaurants />
        </Stack>
      </div>
    </Stack>
  );
}

type Topic = "shows" | "restaurants" | "bookings" | "parks";
const topicLooks = {
  shows: { name: "Shows", icon: Flag },
  restaurants: { name: "Restaurants", icon: Utensils },
  bookings: { name: "Your bookings", icon: CalendarCheck },
  parks: { name: "Park times", icon: Clock },
};
const withTrip: Topic[] = ["shows", "restaurants", "bookings", "parks"];
const withoutTrip = withTrip.filter((topic) => topic !== "bookings");

const useTopics = () => (useHasTrip() ? withTrip : withoutTrip);

export function TabsLayout() {
  const summary = useTodaySummary();
  const content: Record<Topic, ReactNode> = {
    shows: <ShowTimes wide />,
    restaurants: <Restaurants side unfolded="all" />,
    bookings: <Bookings />,
    parks: <ParkTimes />,
  };
  return (
    <TopicTabs
      label="What's on today"
      topics={useTopics().map((id) => ({
        id,
        ...topicLooks[id],
        detail: summary[id],
        content: content[id],
      }))}
    />
  );
}

export function SideMenu() {
  const topics = useTopics();
  const summary = useTodaySummary();
  const current = useSectionInView(topics);
  const content: Record<Topic, ReactNode> = {
    shows: <ShowTimes wide />,
    restaurants: <Restaurants side unfolded="none" />,
    bookings: <Bookings />,
    parks: <ParkTimes />,
  };
  return (
    <div className="grid grid-cols-[minmax(13rem,1fr)_minmax(0,4fr)] items-start gap-6">
      <nav
        aria-label="On this page"
        className="tall:sticky tall:top-[96px] rounded-3xl border border-line bg-surface p-1.5"
      >
        <ul className="space-y-1">
          {topics.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={current === id ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  jumpToSection(id);
                }}
                className={`${topicClass} aria-[current=location]:bg-accent aria-[current=location]:bg-linear-to-r aria-[current=location]:from-accent aria-[current=location]:to-accent-end aria-[current=location]:text-on-accent`}
              >
                <TopicName {...topicLooks[id]} detail={summary[id]} />
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Stack>
        {topics.map((id) => (
          <div key={id} id={id} className="scroll-mt-[96px]">
            {content[id]}
          </div>
        ))}
      </Stack>
    </div>
  );
}

export function ParkColumns() {
  const hasTrip = useHasTrip();
  const { status, performances, ...at } = useTodaysShows();
  const elsewhere = performances.filter(({ park }) => park === null);
  return (
    <Stack>
      {hasTrip && <Bookings />}
      <div className="grid grid-cols-2 items-start gap-6">
        {parks.map(({ id, name }) => (
          <section key={id} className="min-w-0 rounded-3xl border border-line bg-surface p-[24px]">
            <h2 className="font-bold text-2xl text-title">{name}</h2>
            <div className="mt-2 flex min-h-11 flex-wrap items-start justify-between gap-x-4">
              <div>
                <ParkHoursOnDay parkId={id} />
              </div>
              <EarlyAccess parkId={id} />
            </div>
            <PartTitle icon={<Flag aria-hidden="true" size={20} />}>Shows</PartTitle>
            {status === "checking" ? (
              <CheckingShows />
            ) : (
              <ShowList
                {...at}
                performances={performances.filter(({ park }) => park === name)}
                underPark
                none={
                  performances.length > 0 ? "No shows listed for this park today." : NO_SHOW_TIMES
                }
              />
            )}
            <PartTitle icon={<Utensils aria-hidden="true" size={20} />}>Restaurants</PartTitle>
            <RestaurantsInPark park={name} />
          </section>
        ))}
      </div>
      {elsewhere.length > 0 && (
        <Section title="Shows with no park listed" icon={Flag}>
          <ShowList {...at} performances={elsewhere} none={NO_SHOW_TIMES} />
        </Section>
      )}
    </Stack>
  );
}

function RestaurantsInPark({ park }: { park: string }) {
  const { today } = useDay();
  return <OpeningHours day={today} park={park} unfolded="none" />;
}

function PartTitle({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <h3 className="mt-5 mb-1 flex items-center gap-2 border-line border-t pt-4 font-bold text-accent text-lg">
      {icon}
      {children}
    </h3>
  );
}

export function DayTimeline() {
  const hasTrip = useHasTrip();
  return (
    <Stack>
      <ParkTimesStrip />
      {hasTrip && <Bookings />}
      <ShowTimelineCard />
      <Restaurants side unfolded="none" />
    </Stack>
  );
}
