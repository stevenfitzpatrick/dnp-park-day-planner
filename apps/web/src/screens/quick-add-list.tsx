import { formatParisTime, parisDate, toMs } from "@planner/planning-engine";
import { Drama, FerrisWheel, MapPin, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { rideNames } from "../data/ride-facts.ts";
import { usualQueueMinutes } from "../data/usual-queues.ts";
import { useCurrentTime } from "../state/clock.ts";
import { useFavourites } from "../state/favourites.ts";
import { useLiveQueues } from "../state/live-queues.ts";
import type { Addable, When } from "../state/my-day.ts";
import { findByName } from "../state/place-search.ts";
import { resortLive } from "../state/resort-live.ts";
import { hotelsByType, type TypeOnDay, villageOnDay } from "../state/restaurants.ts";
import { RowButton, SearchField } from "../ui/controls.tsx";
import { focusOnMount } from "../ui/focus.ts";
import { RoundIcon } from "../ui/hotel-art.tsx";
import { RestaurantBadge } from "../ui/restaurant-art.tsx";
import { addToDay, BeforeAdding, questionTitles, useQuestion, whenToEat } from "./day-adding.tsx";
import { parks, useTodaysShows } from "./day-cards.tsx";
import { useRestaurantsOn } from "./restaurants-card.tsx";
import { shortName, useShowsOn } from "./show-times.tsx";

const LISTED = 5;
const FOUND = 12;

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
  query: givenQuery,
  onAdded,
}: {
  day: string;
  /** Set when the screen around the list has its own box to type in. */
  query?: string;
  onAdded: () => void;
}) {
  const [ownQuery, setQuery] = useState("");
  const query = givenQuery ?? ownQuery;
  const isToday = day === parisDate(useCurrentTime());
  const whenDone: When = isToday ? "now" : { someTimeOn: day };
  const rides = useRideChoices(whenDone);
  const food = useFoodChoices(day);
  const shows = useShowChoices(day, isToday);
  const question = useQuestion();
  const [picked, setPicked] = useState<Pick<Choice, "thing" | "when">>();
  const typed = query.trim();
  const found = findByName([...rides.all, ...food.all, ...shows.started, ...shows.ahead], typed);
  const groups = typed
    ? [{ title: "Found", choices: found.slice(0, FOUND) }]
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
    if (isToday && question) {
      setPicked({ thing, when });
      return;
    }
    onAdded();
    addToDay(thing, when);
  };
  if (picked && question)
    return (
      <div className="px-card">
        <h3 ref={focusOnMount} tabIndex={-1} className="pb-2 font-bold text-lg">
          {questionTitles[question]}
        </h3>
        <BeforeAdding question={question} {...picked} onAdded={onAdded} />
      </div>
    );
  return (
    <>
      {givenQuery === undefined && (
        <div className="px-card pb-2">
          <SearchField label="Find a ride, show or restaurant" value={query} onChange={setQuery} />
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-card pb-[max(20px,env(safe-area-inset-bottom))]">
        {groups.map(
          ({ title, choices }) =>
            choices.length > 0 && (
              <section key={title} className="pt-3">
                <h3 className="pb-1 font-bold text-accent text-sm">{title}</h3>
                <ul className="divide-y divide-line">
                  {choices.map((choice) => (
                    <ChoiceRow key={choice.id} choice={choice} onPress={() => pick(choice)} />
                  ))}
                </ul>
              </section>
            ),
        )}
        {typed && (
          <ul className="pt-3">
            <ChoiceRow
              choice={{
                name: `Add “${typed}”`,
                detail: "In your own words",
                picture: <RoundIcon icon={MapPin} />,
              }}
              onPress={() =>
                pick({ thing: { kind: "other", placeId: null, name: typed }, when: whenDone })
              }
            />
          </ul>
        )}
      </div>
    </>
  );
}

function ChoiceRow({
  choice: { name, detail, picture },
  onPress,
}: {
  choice: Pick<Choice, "name" | "detail" | "picture">;
  onPress: () => void;
}) {
  return (
    <li>
      <RowButton onPress={onPress} className="flex items-center gap-4 py-2">
        {picture}
        <span className="min-w-0 flex-1">
          <span className="wrap-anywhere block font-semibold leading-snug">{name}</span>{" "}
          <span className="block text-muted text-sm">{detail}</span>
        </span>
        <span className="grid size-[32px] shrink-0 place-items-center rounded-full border-2 border-accent text-accent">
          <Plus aria-hidden="true" size={20} strokeWidth={2.4} />
        </span>
      </RowButton>
    </li>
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
    picture: <RoundIcon icon={Drama} />,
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
