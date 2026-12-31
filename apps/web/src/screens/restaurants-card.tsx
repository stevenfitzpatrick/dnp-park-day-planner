import { formatParisTime } from "@planner/planning-engine";
import {
  CalendarCheck,
  Check,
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
import { type RestaurantType, restaurantTypes } from "../data/restaurant-facts.ts";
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
import { useDay } from "./day-cards.tsx";
import { SeeMenu } from "./restaurant-menu.tsx";

export type OpenLands = { open: string[]; onChange: (open: string[]) => void };
export const HOTELS = "hotels";
export const landAnchor = (name: string) => `land-${name.replaceAll(/[^A-Za-z]+/g, "-")}`;

export function Restaurants({
  day: picked,
  folded = false,
  openLands,
}: {
  day?: string;
  folded?: boolean;
  openLands?: OpenLands;
}) {
  const { day, label } = useDay(picked);
  return (
    <Section title="Restaurants" icon={Utensils} action={label}>
      <OpeningHours day={day} folded={folded} openLands={openLands} />
      {folded ? <FoldedHotels /> : <InTheHotels />}
    </Section>
  );
}

const askNothing = () => () => {};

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

function OpeningHours({
  day,
  folded,
  openLands,
}: {
  day: string;
  folded: boolean;
  openLands: OpenLands | undefined;
}) {
  const { today } = useDay();
  const { hours, lands } = useRestaurantsOn(day);
  if (hours.status === "checking")
    return (
      <p
        className={`${folded ? "min-h-[36rem]" : "min-h-[81.5625rem] desk:min-h-[77.1875rem]"} text-muted`}
      >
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
        label="Restaurants by land"
        startOpen={lands !== null && !folded}
        controlled={openLands}
        sections={[...(lands ?? []), villageOnDay(day)].map((land) => ({
          id: land.name,
          anchor: landAnchor(land.name),
          title: land.name,
          summary: <Totals land={land} />,
          content: land.hasHours ? (
            <RestaurantsByType types={land.types} />
          ) : (
            <WithoutHours types={land.types} />
          ),
        }))}
      />
      <div className="space-y-2 border-line border-t pt-2.5 text-muted text-sm empty:hidden">
        {someHaveNoHours && (
          <p>
            Many snack stands list no hours, so they may be open or closed. Check the park's app.
          </p>
        )}
        {hours.status === "known" && hours.missingNames.length > 0 && (
          <p>Could not check: {hours.missingNames.join(", ")}.</p>
        )}
        {lands && day > today && <p>Planned hours, which can change.</p>}
      </div>
    </div>
  );
}

const hotelSections = hotelsByType.map(({ hotel, count, types }) => ({
  id: hotel.id,
  title: hotel.name,
  icon: <HotelBadge hotelId={hotel.id} />,
  summary: <span className="text-muted text-sm">{count} places to eat or drink</span>,
  content: <RestaurantsByType types={types} listNames />,
}));

function FoldedHotels() {
  return (
    <div className="border-line border-t">
      <FoldingList
        label="Hotels"
        startOpen={false}
        sections={[
          {
            id: HOTELS,
            title: "In the Disney hotels",
            summary: <span className="text-muted text-sm">{hotelSections.length} hotels</span>,
            content: (
              <>
                <p className="pb-2 text-muted text-sm">
                  We have no live hours for these. Many of the menus say when meals are served.
                </p>
                <FoldingList
                  label="Restaurants by hotel"
                  startOpen={false}
                  sections={hotelSections}
                />
              </>
            ),
          },
        ]}
      />
    </div>
  );
}

function InTheHotels() {
  return (
    <div id={HOTELS} className="mt-4 scroll-mt-[125px] border-line border-t pt-4">
      <h3 tabIndex={-1} className="font-bold text-title text-xl">
        In the Disney hotels
      </h3>
      <p className="pt-1 pb-2 text-muted text-sm">
        We have no live hours for these. Many of the menus say when meals are served.
      </p>
      <FoldingList label="Restaurants by hotel" startOpen={false} sections={hotelSections} />
    </div>
  );
}

function WithoutHours({ types }: { types: TypeOnDay[] }) {
  return (
    <>
      <p className="pb-3 text-muted text-sm">
        We have no opening hours for Disney Village.{" "}
        <a
          href="https://www.disneylandparis.com/en-usd/destinations/disney-village"
          className="-my-3 inline-block min-h-[44px] py-3 text-accent underline underline-offset-4"
        >
          See the official page
        </a>
      </p>
      <RestaurantsByType types={types} listNames />
    </>
  );
}

type Status = "open" | "planned" | "soon" | "later" | "closed";

const statuses: Record<
  Status,
  { name: string; count: (n: number) => string; icon: LucideIcon; look: string }
> = {
  open: {
    name: "Open",
    count: (n) => `${n} open`,
    icon: Check,
    look: "border-good bg-good text-surface",
  },
  planned: {
    name: "Due to open",
    count: (n) => `${n} due to open`,
    icon: CalendarCheck,
    look: "border-good bg-good-soft text-good",
  },
  soon: {
    name: "Opening soon",
    count: (n) => `${n} opening soon`,
    icon: Hourglass,
    look: "border-warn bg-warn-soft text-warn",
  },
  later: {
    name: "Later",
    count: (n) => `${n} later`,
    icon: Clock,
    look: "border-field bg-surface text-muted",
  },
  closed: {
    name: "Closed",
    count: (n) => `${n} closed`,
    icon: X,
    look: "border-bad bg-bad-soft text-bad",
  },
};
const statusOrder: Status[] = ["open", "planned", "soon", "later", "closed"];

function statusOf({ kind }: RestaurantState): Status {
  switch (kind) {
    case "refurbishment":
    case "closed":
    case "not-open-now":
    case "finished":
      return "closed";
    default:
      return kind;
  }
}

function StatusPill({ status, children }: { status: Status; children: string }) {
  const { icon: Icon, look } = statuses[status];
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-bold text-xs ${look}`}
    >
      <Icon aria-hidden="true" size={13} strokeWidth={3} className="shrink-0" />
      {children}
    </span>
  );
}

function Totals({ land }: { land: LandOnDay }) {
  const unknown = land.hasHours
    ? 0
    : land.types.reduce((total, { withoutHours }) => total + withoutHours.length, 0);
  const inLand = land.types.flatMap(({ restaurants }) =>
    restaurants.map(({ state }) => statusOf(state)),
  );
  return (
    <>
      {unknown > 0 && (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-field bg-surface px-2.5 py-0.5 font-bold text-muted text-xs">
          <CircleQuestionMark aria-hidden="true" size={13} strokeWidth={3} className="shrink-0" />
          {unknown} with no hours
        </span>
      )}
      {statusOrder.map((status) => {
        const count = inLand.filter((other) => other === status).length;
        return (
          count > 0 && (
            <Fragment key={status}>
              {" "}
              <StatusPill status={status}>{statuses[status].count(count)}</StatusPill>
            </Fragment>
          )
        );
      })}
    </>
  );
}

const typeIcons: Record<RestaurantType, LucideIcon> = {
  table: ConciergeBell,
  buffet: BuffetDish,
  quick: ShoppingBag,
  lounge: Coffee,
  snacks: IceCreamCone,
  other: Store,
};

function RestaurantsByType({
  types,
  listNames = false,
}: {
  types: TypeOnDay[];
  listNames?: boolean;
}) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-paper px-3.5">
      {types.map((group) => (
        <TypeGroup key={group.type} group={group} listNames={listNames} />
      ))}
    </div>
  );
}

function TypeGroup({
  group: { type, restaurants, withoutHours },
  listNames,
}: {
  group: TypeOnDay;
  listNames: boolean;
}) {
  const Icon = typeIcons[type];
  const name = restaurantTypes.find((known) => known.type === type)?.name;
  return (
    <div className="py-3">
      <div className="flex items-center gap-2.5">
        <Icon aria-hidden="true" size={20} className="shrink-0 text-accent" />
        <h4 className="font-bold text-accent leading-snug">{name}</h4>
      </div>
      {restaurants.length > 0 && (
        <ul className="pt-1">
          {restaurants.map((restaurant) => (
            <RestaurantRow key={restaurant.id} restaurant={restaurant} />
          ))}
        </ul>
      )}
      {listNames && withoutHours.length > 0 && (
        <ul className="pt-1">
          {withoutHours.map((place) => (
            <li
              key={place.id}
              className="flex items-center gap-2.5 py-1.5 font-semibold leading-snug"
            >
              <RestaurantBadge place={place} />
              <PlaceWithMenu place={place} />
            </li>
          ))}
        </ul>
      )}
      {!listNames && withoutHours.length > 0 && (
        <div className="pt-1 text-sm">
          <p className="text-muted">No hours listed:</p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-x-3 gap-y-2 pt-1.5">
            {withoutHours.map((place) => (
              <li key={place.id} className="flex items-center gap-2 leading-snug">
                <RestaurantBadge place={place} />
                <PlaceWithMenu place={place} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PlaceWithMenu({ place: { id, name } }: { place: { id: string; name: string } }) {
  return (
    <span className="min-w-0">
      <span className="block">{name}</span>
      <SeeMenu id={id} name={name} />
    </span>
  );
}

function RestaurantRow({ restaurant }: { restaurant: RestaurantOnDay }) {
  const { name, state } = restaurant;
  const status = statusOf(state);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 py-1.5">
      <RestaurantBadge place={restaurant} />
      <span className="flex-1 basis-32">
        <span
          className={`block leading-snug ${status === "closed" ? "text-muted" : "font-semibold"}`}
        >
          {name}
        </span>{" "}
        <span className="block text-muted text-sm tabular-nums">{describe(state)}</span>
        <SeeMenu id={restaurant.id} name={name} />
      </span>
      <StatusPill status={status}>{statuses[status].name}</StatusPill>
    </li>
  );
}

function describe(state: RestaurantState): string {
  switch (state.kind) {
    case "refurbishment":
      return "Being refurbished";
    case "closed":
      return "All day";
    case "not-open-now":
      return `Due to be open until ${formatParisTime(state.closesAt)}`;
    case "soon":
    case "later":
      return `Opens ${formatParisTime(state.opensAt)}`;
    case "open":
      return `Until ${formatParisTime(state.closesAt)}`;
    case "finished":
      return `Since ${formatParisTime(state.closesAt)}`;
    case "planned":
      return `${formatParisTime(state.opensAt)} to ${formatParisTime(state.closesAt)}`;
  }
}
