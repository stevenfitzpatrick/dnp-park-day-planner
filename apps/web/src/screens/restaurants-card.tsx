import { formatParisTime, toMs } from "@planner/planning-engine";
import {
  CalendarCheck,
  Check,
  ChevronRight,
  CircleQuestionMark,
  Clock,
  Coffee,
  ConciergeBell,
  Hourglass,
  IceCreamCone,
  type LucideIcon,
  ShoppingBag,
  Store,
  Utensils,
  X,
} from "lucide-react";
import { Fragment, useSyncExternalStore } from "react";
import { menuFor } from "../data/menus/index.ts";
import { type RestaurantType, restaurantTypes } from "../data/restaurant-facts.ts";
import { askNothing } from "../state/live-store.ts";
import { shortPrice } from "../state/meal-cost.ts";
import type { When } from "../state/my-day.ts";
import { resortLive } from "../state/resort-live.ts";
import {
  hotelsByType,
  hoursFromLiveFeed,
  type LandOnDay,
  liveFeedHasHoursFor,
  type RestaurantOnDay,
  type RestaurantState,
  restaurantHours,
  restaurantList,
  restaurantsOnDay,
  type TypeOnDay,
  villageOnDay,
} from "../state/restaurants.ts";
import { BuffetDish } from "../ui/buffet-icon.ts";
import { FoldingList } from "../ui/controls.tsx";
import { HotelBadge } from "../ui/hotel-art.tsx";
import { Section } from "../ui/layout.tsx";
import { RestaurantBadge } from "../ui/restaurant-art.tsx";
import { InYourDay, whenToEat } from "./day-adding.tsx";
import { useDay } from "./day-cards.tsx";
import { OpenMenu } from "./restaurant-menu.tsx";

export function Restaurants() {
  const { today, label } = useDay();
  return (
    <Section title="Restaurants" icon={Utensils} action={label}>
      <RestaurantsOn day={today} />
    </Section>
  );
}

export function useRestaurantsOn(day: string) {
  const { now, today } = useDay();
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const isInLiveFeed = day === today && liveFeedHasHoursFor(live, day);
  const isWaiting = day === today && live.status === "checking";
  const list = useSyncExternalStore(
    isInLiveFeed ? restaurantList.subscribe : askNothing,
    restaurantList.current,
  );
  const schedules = useSyncExternalStore(
    isInLiveFeed || isWaiting ? askNothing : restaurantHours.subscribe,
    restaurantHours.current,
  );
  const hours = isInLiveFeed && live.status === "known" ? hoursFromLiveFeed(list, live) : schedules;
  const lands =
    hours.status === "known" ? restaurantsOnDay(hours.restaurants, live, day, now) : null;
  return { hours, lands };
}

export function RestaurantsOn({ day }: { day: string }) {
  const { today } = useDay();
  const { hours, lands } = useRestaurantsOn(day);
  if (hours.status === "checking")
    return (
      <p className="min-h-[112.8125rem] desk:min-h-[87.0625rem] text-muted">
        Checking opening hours
      </p>
    );
  const someHaveNoHours = lands?.some(({ types }) =>
    types.some(({ withoutHours }) => withoutHours.length > 0),
  );
  return (
    <div className="arrives">
      {!lands && (
        <p className="border-line border-b pb-2.5 text-muted">
          {hours.status === "unknown" || day === today
            ? "Restaurant opening hours in the parks are not available right now."
            : "No opening hours published for the parks on this day yet. Look again nearer the day."}
        </p>
      )}
      <FoldingList
        label="Restaurants by area"
        startOpen={lands !== null}
        sections={[
          ...[...(lands ?? []), villageOnDay(day)].map((land) => ({
            id: land.name,
            title: land.name,
            summary: <LandSummary land={land} />,
            content: land.hasHours ? (
              <RestaurantsByType types={land.types} day={day} saysNoHours />
            ) : (
              <VillageRestaurants types={land.types} day={day} />
            ),
          })),
          allHotels(day),
        ]}
      />
      <div className="space-y-2 border-line border-t pt-2.5 text-muted text-sm">
        {someHaveNoHours && (
          <p>
            Many snack stands list no hours, so they may be open or closed. Check the park's app.
          </p>
        )}
        {hours.status === "known" && hours.missingNames.length > 0 && (
          <p>Could not check: {hours.missingNames.join(", ")}.</p>
        )}
        <p>Prices are a rough guide for one adult. The menu says what they cover.</p>
        {lands && day > today && <p>Planned hours, which can change.</p>}
      </div>
    </div>
  );
}

const isDueToOpen = ({ state }: RestaurantOnDay) => "opensAt" in state || state.kind === "open";

export const countWithHours = (lands: LandOnDay[]) =>
  lands.flatMap(({ types }) => types.flatMap(({ restaurants }) => restaurants)).filter(isDueToOpen)
    .length;

const hotelPlaces = hotelsByType.reduce((total, { count }) => total + count, 0);
const hotelSections = (day: string) =>
  hotelsByType.map(({ hotel, count, types }) => ({
    id: hotel.id,
    title: hotel.name,
    icon: <HotelBadge hotelId={hotel.id} />,
    summary: `${count} places to eat or drink`,
    content: <RestaurantsByType types={types} day={day} level="h5" />,
  }));

const allHotels = (day: string) => ({
  id: "hotels",
  title: "Disney hotels",
  summary: `${hotelPlaces} places in ${hotelsByType.length} hotels`,
  content: (
    <>
      <p className="pb-2 text-muted text-sm">
        We have no live hours for these. Many of the menus say when meals are served.
      </p>
      <FoldingList
        label="Restaurants by hotel"
        startOpen={false}
        level="h4"
        sections={hotelSections(day)}
      />
    </>
  ),
});

function VillageRestaurants({ types, day }: { types: TypeOnDay[]; day: string }) {
  return (
    <>
      <p className="text-muted text-sm">
        We have no opening hours for Disney Village.{" "}
        <a
          href="https://www.disneylandparis.com/en-usd/destinations/disney-village"
          className="text-link -my-0.5"
        >
          See the official page
        </a>
      </p>
      <RestaurantsByType types={types} day={day} />
    </>
  );
}

const listFormat = new Intl.ListFormat("en-GB", { type: "unit" });

function landStatuses({ types }: LandOnDay): Status[] {
  const states = types.flatMap(({ restaurants }) => restaurants.map(({ state }) => state));
  const count = (kind: RestaurantState["kind"]) =>
    states.filter((state) => state.kind === kind).length;
  const counted = (look: Look, count: number, words: string): Status[] =>
    count > 0 ? [{ look, words: `${count} ${words}` }] : [];

  const open = [
    ...counted("open", count("open"), "open now"),
    ...counted("planned", count("planned"), "due to open"),
  ];
  if (open.length > 0) return [...open, ...counted("soon", count("soon"), "opening soon")];

  const [next] = states
    .flatMap((state) => (state.kind === "soon" || state.kind === "later" ? [state] : []))
    .sort((a, b) => toMs(a.opensAt) - toMs(b.opensAt));
  if (next) return [{ look: next.kind, words: `First opens ${formatParisTime(next.opensAt)}` }];

  const withoutHours = types.reduce((total, type) => total + type.withoutHours.length, 0);
  return [
    ...counted("unknown", withoutHours, "with no hours listed"),
    ...counted("closed", states.length, "closed"),
  ];
}

function LandSummary({ land }: { land: LandOnDay }) {
  const names = listFormat.format(land.types.map(({ type }) => typeLooks[type].inSummary));
  return (
    <>
      {landStatuses(land).map(({ look, words }) => (
        <Fragment key={look}>
          <span className={`font-bold ${looks[look].colour}`}>{words}</span>
          {" · "}
        </Fragment>
      ))}
      {`${names.charAt(0).toUpperCase()}${names.slice(1)}`}
    </>
  );
}

const typeLooks: Record<RestaurantType, { icon: LucideIcon; inSummary: string }> = {
  table: { icon: ConciergeBell, inSummary: "sit-down" },
  buffet: { icon: BuffetDish, inSummary: "buffet" },
  quick: { icon: ShoppingBag, inSummary: "quick service" },
  lounge: { icon: Coffee, inSummary: "bars" },
  snacks: { icon: IceCreamCone, inSummary: "snacks" },
  other: { icon: Store, inSummary: "other places" },
};

function RestaurantsByType({
  types,
  day,
  level: Heading = "h4",
  saysNoHours = false,
}: {
  types: TypeOnDay[];
  day: string;
  level?: "h4" | "h5";
  saysNoHours?: boolean;
}) {
  const { now } = useDay();
  return types.map(({ type, restaurants, withoutHours }) => {
    const { icon: Icon } = typeLooks[type];
    return (
      <div key={type} className="pt-3">
        <Heading className="flex items-center gap-2 pb-1 font-bold text-accent text-sm">
          <Icon aria-hidden="true" size={18} className="shrink-0" />
          {restaurantTypes.find((known) => known.type === type)?.name}
        </Heading>
        <ul className="divide-y divide-line">
          {restaurants.map((restaurant) => (
            <RestaurantRow
              key={restaurant.id}
              place={restaurant}
              status={statusOf(restaurant.state)}
              when={whenToEat(restaurant.state, day, now)}
            />
          ))}
          {withoutHours.map((place) => (
            <RestaurantRow
              key={place.id}
              place={place}
              status={saysNoHours ? noHoursListed : undefined}
              when={whenToEat(undefined, day, now)}
            />
          ))}
        </ul>
      </div>
    );
  });
}

type Look = "open" | "planned" | "soon" | "later" | "closed" | "unknown";
type Status = { look: Look; words: string };

const looks: Record<Look, { icon: LucideIcon; colour: string }> = {
  open: { icon: Check, colour: "text-good" },
  planned: { icon: CalendarCheck, colour: "text-good" },
  soon: { icon: Hourglass, colour: "text-warn" },
  later: { icon: Clock, colour: "text-muted" },
  closed: { icon: X, colour: "text-bad" },
  unknown: { icon: CircleQuestionMark, colour: "text-muted" },
};

const noHoursListed: Status = { look: "unknown", words: "No hours listed" };

function statusOf(state: RestaurantState): Status {
  switch (state.kind) {
    case "open":
      return { look: "open", words: `Open until ${formatParisTime(state.closesAt)}` };
    case "planned":
      return {
        look: "planned",
        words: `Open ${formatParisTime(state.opensAt)} to ${formatParisTime(state.closesAt)}`,
      };
    case "soon":
      return { look: "soon", words: `Opens soon, ${formatParisTime(state.opensAt)}` };
    case "later":
      return { look: "later", words: `Opens ${formatParisTime(state.opensAt)}` };
    case "finished":
      return { look: "closed", words: `Closed at ${formatParisTime(state.closesAt)}` };
    case "not-open-now":
      return { look: "closed", words: "Not open right now" };
    case "closed":
      return { look: "closed", words: "Closed all day" };
    case "refurbishment":
      return { look: "closed", words: "Being refurbished" };
  }
}

function StatusLine({ status: { look, words } }: { status: Status }) {
  const { icon: Icon, colour } = looks[look];
  return (
    <span className={`status flex items-center gap-1.5 font-bold text-sm ${colour}`}>
      {look === "unknown" ? (
        <Icon aria-hidden="true" size={18} strokeWidth={2.5} className="shrink-0" />
      ) : (
        <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-current">
          <Icon aria-hidden="true" size={12} strokeWidth={3.5} className="text-surface" />
        </span>
      )}
      {words}
    </span>
  );
}

const rowClass = "restaurant-row card-row min-h-[72px] py-2.5";

function RestaurantRow({
  place,
  status,
  when,
}: {
  place: { id: string; name: string };
  status: Status | undefined;
  when: When | null;
}) {
  const menu = menuFor(place.id, place.name);
  const isClosed = status?.look === "closed";
  const row = (
    <>
      <span className={`badge ${isClosed ? "opacity-60 grayscale" : ""}`}>
        <RestaurantBadge place={place} size={52} />
      </span>
      <span className="name leading-snug">
        <span className={`block font-bold ${isClosed ? "text-muted" : ""}`}>{place.name}</span>{" "}
        {menu && <span className="block text-muted text-sm">{menu.food}</span>}
      </span>{" "}
      {status && <StatusLine status={status} />}{" "}
      {menu?.cost && (
        <span className="price text-sm leading-snug">
          <span className="whitespace-nowrap font-bold">{shortPrice(menu.cost.adult)}</span>{" "}
          <span className="text-muted">per adult</span>
        </span>
      )}{" "}
      {menu && (
        <span className="chevron text-accent">
          <ChevronRight aria-hidden="true" size={18} />
          <span className="sr-only">See menu</span>
        </span>
      )}
    </>
  );
  return (
    <li className="flex items-center gap-3">
      <div className="@container min-w-0 flex-1">
        {menu ? (
          <OpenMenu place={place} menu={menu} className={`${rowClass} rounded-xl hover:bg-paper`}>
            {row}
          </OpenMenu>
        ) : (
          <div className={rowClass}>{row}</div>
        )}
      </div>
      {when && (
        <InYourDay thing={{ kind: "meal", placeId: place.id, name: place.name }} when={when} />
      )}
    </li>
  );
}
