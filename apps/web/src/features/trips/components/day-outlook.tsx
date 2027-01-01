import { daysBetween, formatDay, formatParisTime } from "@planner/planning-engine";
import { Drama, type LucideIcon, UtensilsCrossed } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { countWithHours, RestaurantsOn } from "@/features/dining/components/restaurants-card.tsx";
import { useRestaurantsOn } from "@/features/dining/hooks/use-restaurants-on.ts";
import { ShowTimesOn } from "@/features/entertainment/components/show-times.tsx";
import { useShowsOn } from "@/features/entertainment/hooks/use-shows-on.ts";
import { parks } from "@/features/resort/components/day-cards.tsx";
import { hoursByPark, parkHoursFor } from "@/services/themeparks/day-times.ts";
import { PagedPanelLink } from "@/shared/components/ui/dialog.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useTrip } from "../state/trip-context.tsx";

const DAYS_AHEAD_IN_THE_FEED = 30;

export function DayParkHours({ day }: { day: string }) {
  const { stay, parkByDay } = useTrip().trip.plan;
  const today = useToday();
  const store = parkHoursFor(day, today);
  const feed = useSyncExternalStore(store.subscribe, store.current);
  if (day < today) return null;

  const chosen = parks.find(({ id }) => id === parkByDay[day]);
  const wantsEarlyAccess = stay.extraMagicTime !== false;
  const line = (words: string, detail: string | null) => (
    <HoursLine words={words} detail={wantsEarlyAccess ? detail : null} />
  );
  const hoursLines = () => {
    if (feed.status === "checking") return line("Checking park hours", "One moment");
    if (feed.status === "unknown") return line("Park hours unknown", "Not available right now");
    const groups = hoursByPark(feed.parks, day, chosen?.id);
    if (!groups.some(({ hours }) => hours))
      return line("Park hours not published yet", "They'll appear here");
    return groups.map(({ name, hours }) => (
      <div key={name}>
        {hours
          ? line(
              `${chosen ? "Open" : `${name ?? "Parks"} open`} ${formatParisTime(hours.opensAt)} to ${formatParisTime(hours.closesAt)}`,
              hours.earlyEntryFrom && `Early access from ${formatParisTime(hours.earlyEntryFrom)}`,
            )
          : line(`${name} hours not published yet`, null)}
      </div>
    ));
  };
  return (
    <>
      {chosen && <p className="text-sm">{chosen.name}</p>}
      {hoursLines()}
    </>
  );
}

function HoursLine({ words, detail }: { words: string; detail: string | null }) {
  return (
    <p className="flex flex-col text-sm tabular-nums desk:flex-row desk:flex-wrap desk:gap-x-2">
      <span className="font-semibold">{words}</span>{" "}
      {detail && <span className="text-muted">{detail}</span>}
    </p>
  );
}

export function DayShowsAndRestaurants({ day }: { day: string }) {
  const ahead = daysBetween(useToday(), day);
  if (ahead < 0 || ahead > DAYS_AHEAD_IN_THE_FEED) return null;
  return <PublishedTimes day={day} />;
}

function PublishedTimes({ day }: { day: string }) {
  const shows = useShowsOn(day);
  const { hours, lands } = useRestaurantsOn(day);
  const showCount = shows.upcoming.length;
  const restaurantCount = countWithHours(lands ?? []);
  const isChecking = shows.status === "checking" || hours.status === "checking";
  const problems = [
    shows.status === "unknown" && "Show times unavailable",
    hours.status === "unknown" && "Restaurant hours unavailable",
  ].filter((problem) => problem !== false);
  if (!isChecking && showCount + restaurantCount + problems.length === 0) return null;
  return (
    <div className="mt-2 flex min-h-[44px] flex-wrap items-center gap-2">
      {showCount > 0 && (
        <TimesButton
          day={day}
          title="Show times"
          icon={Drama}
          words={`${showCount} ${showCount === 1 ? "show" : "shows"}`}
        >
          <ShowTimesOn day={day} />
        </TimesButton>
      )}
      {restaurantCount > 0 && (
        <TimesButton
          day={day}
          title="Restaurants"
          icon={UtensilsCrossed}
          words={`${restaurantCount} ${restaurantCount === 1 ? "restaurant" : "restaurants"}`}
        >
          <RestaurantsOn day={day} />
        </TimesButton>
      )}
      {problems.map((problem) => (
        <p key={problem} className="text-muted text-sm">
          {problem}
        </p>
      ))}
    </div>
  );
}

function TimesButton({
  day,
  title,
  icon: Icon,
  words,
  children,
}: {
  day: string;
  title: string;
  icon: LucideIcon;
  words: string;
  children: ReactNode;
}) {
  return (
    <PagedPanelLink
      title={title}
      intro={formatDay(day)}
      picture={
        <span className="grid size-[48px] shrink-0 place-items-center rounded-full bg-paper text-accent">
          <Icon aria-hidden="true" size={24} />
        </span>
      }
      trigger={
        <>
          <Icon aria-hidden="true" size={18} className="shrink-0 max-[24rem]:hidden" />
          <span>
            {words} <span className="sr-only">on {formatDay(day)}</span>
          </span>
        </>
      }
      triggerClass="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-field px-3 font-semibold text-accent text-sm hover:bg-paper"
      pages={[{ id: "times", name: title, icon: Icon, content: children }]}
      keepsHeight
    />
  );
}
