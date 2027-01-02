import { formatParisTime, parisDate, toMs } from "@planner/planning-engine";
import { FerrisWheel, MapPin, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { RestaurantBadge } from "@/features/dining/components/restaurant-art.tsx";
import { useRestaurantsOn } from "@/features/dining/hooks/use-restaurants-on.ts";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { useShowsOn } from "@/features/entertainment/hooks/use-shows-on.ts";
import { shortName } from "@/features/entertainment/utils/short-name.ts";
import { parks } from "@/features/resort/components/day-cards.tsx";
import { useTodaysShows } from "@/features/resort/hooks/use-day.tsx";
import { usualQueueMinutes } from "@/features/rides/data/usual-queues.ts";
import { useLiveQueues } from "@/features/rides/hooks/use-live-queues.ts";
import { useFavourites } from "@/features/rides/state/favourites.ts";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { hotelsByType, type TypeOnDay, villageOnDay } from "@/services/themeparks/restaurants.ts";
import { RoundIcon } from "@/shared/components/ui/round-icon.tsx";
import {
  MatchedText,
  SearchGroup,
  SearchList,
  SearchOption,
} from "@/shared/components/ui/search-list.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { focusOnMount } from "@/shared/utils/focus.ts";
import type { Addable, When } from "../state/my-day.ts";
import { findByName } from "../utils/place-search.ts";
import { BeforeAdding, useAddToDay, useAsksFirst, whenToEat } from "./day-adding.tsx";

const LISTED = 5;
const FOUND = 12;
const OWN_WORDS = "own-words";

type Choice = {
  id: string;
  name: string;
  detail: string;
  picture: ReactNode;
  thing: Addable;
  when: When;
};

export function QuickAddList({
  day,
  isIdea = false,
  onAdded,
}: {
  day: string;
  /** Rides are hoped for, even today, rather than just done. */
  isIdea?: boolean;
  onAdded: () => void;
}) {
  const [query, setQuery] = useState("");
  const isToday = day === parisDate(useCurrentTime());
  const whenDone: When = isToday ? "now" : { someTimeOn: day };
  const rides = useRideChoices(isIdea ? { someTimeOn: day } : whenDone);
  const food = useFoodChoices(day);
  const shows = useShowChoices(day, isToday);
  const asksFirst = useAsksFirst();
  const addToDay = useAddToDay();
  const [picked, setPicked] = useState<Pick<Choice, "thing" | "when">>();
  const typed = query.trim();
  const found = findByName(
    [...rides.all, ...food.all, ...shows.started, ...shows.ahead],
    typed,
  ).slice(0, FOUND);
  const groups = typed
    ? [{ title: "Found", choices: found }]
    : [
        rides.starred.length > 0
          ? { title: "Rides you've starred", choices: rides.starred }
          : { title: "Big rides", choices: rides.big },
        { title: isToday ? "Food open now" : "Food", choices: food.first },
        {
          title: isToday ? "Shows still to come" : "Shows",
          choices: shows.ahead.slice(0, LISTED),
        },
      ];
  const pick = ({ thing, when }: Pick<Choice, "thing" | "when">) => {
    if (isToday && asksFirst(thing)) {
      setPicked({ thing, when });
      return;
    }
    onAdded();
    addToDay(thing, when);
  };
  if (picked)
    return (
      <div className="px-card">
        <h3 ref={focusOnMount} tabIndex={-1} className="pb-2 font-bold text-lg">
          {picked.thing.name}
        </h3>
        <BeforeAdding {...picked} onAdded={onAdded} />
      </div>
    );
  return (
    <SearchList
      label="Find a ride, show or restaurant"
      query={query}
      onQueryChange={setQuery}
      describeResults={() => describeFound(found.length)}
    >
      {groups.map(
        ({ title, choices }) =>
          choices.length > 0 && (
            <SearchGroup key={title} title={title}>
              {choices.map((choice) => (
                <ChoiceRow
                  key={choice.id}
                  choice={choice}
                  query={typed}
                  onChoose={() => pick(choice)}
                />
              ))}
            </SearchGroup>
          ),
      )}
      {typed && (
        <div className="pt-3">
          <ChoiceRow
            choice={{
              id: OWN_WORDS,
              name: `Add “${typed}”`,
              detail: "In your own words",
              picture: <RoundIcon icon={MapPin} />,
            }}
            query=""
            onChoose={() =>
              pick({ thing: { kind: "other", placeId: null, name: typed }, when: whenDone })
            }
          />
        </div>
      )}
    </SearchList>
  );
}

const describeFound = (count: number) =>
  count === 0
    ? "Nothing found. You can add it in your own words."
    : `${count} ${count === 1 ? "place" : "places"} found`;

function ChoiceRow({
  choice: { id, name, detail, picture },
  query,
  onChoose,
}: {
  choice: Pick<Choice, "id" | "name" | "detail" | "picture">;
  query: string;
  onChoose: () => void;
}) {
  return (
    <SearchOption id={id} name={name} onChoose={onChoose}>
      {picture}
      <span className="min-w-0 flex-1">
        <span className="wrap-anywhere block font-semibold leading-snug">
          <MatchedText text={name} query={query} />
        </span>{" "}
        <span className="block text-muted text-sm">{detail}</span>
      </span>
      <span className="grid size-[32px] shrink-0 place-items-center rounded-full border-2 border-accent text-accent">
        <Plus aria-hidden="true" size={20} strokeWidth={2.4} />
      </span>
    </SearchOption>
  );
}

function useRideChoices(when: When) {
  const { rideIds } = useFavourites();
  const { queues } = useLiveQueues(resortLive.subscribe);
  const reported = queues.status === "known" ? queues.rides : [];
  const names = new Map([...rideNames, ...reported.map(({ id, name }) => [id, name] as const)]);
  const all = [...names].flatMap(([id, name]): Choice[] => {
    const ride = reported.find((queue) => queue.id === id);
    if (ride?.status === "refurbishment") return [];
    return [
      {
        id,
        name,
        detail: parks.find((park) => park.id === ride?.parkId)?.name ?? "Ride",
        picture: <RoundIcon icon={FerrisWheel} />,
        thing: { kind: "ride", placeId: id, name },
        when,
      },
    ];
  });
  const usualWait = ({ id }: Choice) => usualQueueMinutes.get(id) ?? 0;
  return {
    all,
    starred: all.filter(({ id }) => rideIds.includes(id)),
    big: all.toSorted((a, b) => usualWait(b) - usualWait(a)).slice(0, LISTED),
  };
}

const quickFirst: TypeOnDay["type"][] = ["quick", "table", "buffet"];

function useFoodChoices(day: string) {
  const now = useCurrentTime();
  const { lands } = useRestaurantsOn(day);
  const choicesIn = (types: TypeOnDay[], where: string) =>
    types.flatMap(({ type, restaurants, withoutHours }) =>
      [...restaurants, ...withoutHours.map((place) => ({ ...place, state: undefined }))].flatMap(
        ({ id, name, state }) => {
          const when = whenToEat(state, day, now);
          if (!when) return [];
          const choice: Choice = {
            id,
            name,
            detail: where,
            picture: <RestaurantBadge place={{ id, name }} size={32} />,
            thing: { kind: "meal", placeId: id, name },
            when,
          };
          return [{ choice, type, isOpen: state?.kind === "open" || state?.kind === "planned" }];
        },
      ),
    );
  const all = [
    ...(lands ?? []).flatMap((land) => choicesIn(land.types, land.name)),
    ...choicesIn(villageOnDay(day).types, "Disney Village"),
    ...hotelsByType.flatMap(({ hotel, types }) => choicesIn(types, hotel.name)),
  ];
  return {
    all: all.map(({ choice }) => choice),
    first: quickFirst
      .flatMap((type) => all.filter((food) => food.isOpen && food.type === type))
      .slice(0, LISTED)
      .map(({ choice }) => choice),
  };
}

function useShowChoices(day: string, isToday: boolean) {
  const { upcoming } = useShowsOn(day);
  const { performances, now } = useTodaysShows();
  const choice = (code: string, name: string, startsAt: string, words: string): Choice => ({
    id: `${code} ${startsAt}`,
    name: shortName(name),
    detail: `${words} ${formatParisTime(startsAt)}`,
    picture: <RoundIcon icon={ShowIcon} />,
    thing: { kind: "show", placeId: code, name: shortName(name) },
    when: { startsAt },
  });
  const started = isToday
    ? performances.filter(
        ({ startsAt }) => parisDate(startsAt) === day && toMs(startsAt) <= toMs(now),
      )
    : [];
  const latest = [
    ...new Map(started.map((performance) => [performance.code, performance])).values(),
  ];
  return {
    ahead: upcoming.map(({ code, name, next }) => choice(code, name, next, "Plan it for")),
    started: latest.map(({ code, name, startsAt }) => choice(code, name, startsAt, "Seen at")),
  };
}
