import { formatParisTime } from "@planner/planning-engine";
import {
  CalendarCheck,
  Check,
  Clock,
  Coffee,
  ConciergeBell,
  Hourglass,
  IceCreamCone,
  type LucideIcon,
  ShoppingBag,
  Soup,
  Store,
  Utensils,
  X,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { parkOfLand, type RestaurantType, restaurantTypes } from "../data/restaurant-facts.ts";
import { resortLive } from "../state/resort-live.ts";
import {
  type LandOnDay,
  type RestaurantOnDay,
  type RestaurantState,
  restaurantHours,
  restaurantsOnDay,
  type TypeOnDay,
} from "../state/restaurants.ts";
import { FoldingList } from "../ui/controls.tsx";
import { Section } from "../ui/layout.tsx";
import { useDay } from "./day-cards.tsx";

type Arrangement = { side?: boolean; unfolded?: "first" | "all" | "none"; park?: string };

export function Restaurants({ day: picked, ...arrangement }: { day?: string } & Arrangement) {
  const { day, label } = useDay(picked);
  return (
    <Section title="Restaurants" icon={Utensils} action={label}>
      <OpeningHours day={day} {...arrangement} />
    </Section>
  );
}

export function useRestaurantsOn(day: string) {
  const { now } = useDay();
  const hours = useSyncExternalStore(restaurantHours.subscribe, restaurantHours.current);
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const lands =
    hours.status === "known" ? restaurantsOnDay(hours.restaurants, live, day, now) : null;
  return { hours, lands };
}

const heightWhileChecking = {
  first: "min-h-[77.125rem] desk:min-h-[72.75rem]",
  all: "min-h-[64rem]",
  none: "min-h-[14rem]",
};

export function OpeningHours({
  day,
  side = false,
  unfolded = "first",
  park,
}: { day: string } & Arrangement) {
  const { today } = useDay();
  const { hours, lands: everywhere } = useRestaurantsOn(day);
  if (hours.status === "checking")
    return <p className={`${heightWhileChecking[unfolded]} text-muted`}>Checking opening hours</p>;
  if (hours.status === "unknown" || (!everywhere && day === today))
    return <p className="text-muted">Restaurant opening hours are not available right now.</p>;
  if (!everywhere)
    return (
      <p className="text-muted">
        No opening hours published for this day yet. Look again nearer the day.
      </p>
    );
  const lands = everywhere.filter(({ name }) => !park || parkOfLand(name) === park);
  const someHaveNoHours = lands.some(({ types }) =>
    types.some(({ namesWithoutHours }) => namesWithoutHours.length > 0),
  );
  return (
    <div className="arrives @container/section">
      <FoldingList
        label={park ? `Restaurants in ${park}` : "Restaurants by land"}
        sideBySide={side}
        unfolded={unfolded}
        sections={lands.map((land) => ({
          id: land.name,
          title: land.name,
          summary: <Totals land={land} />,
          content: <RestaurantsByType types={land.types} />,
        }))}
      />
      <div
        className={`space-y-2 text-muted text-sm ${side ? "pt-4" : "border-line border-t pt-2.5"}`}
      >
        {someHaveNoHours && (
          <p>
            Many snack stands list no hours, so they may be open or closed. Check the park's app.
          </p>
        )}
        {hours.missingNames.length > 0 && <p>Could not check: {hours.missingNames.join(", ")}.</p>}
        {day > today && <p>Planned hours, which can change.</p>}
      </div>
    </div>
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
  const inLand = land.types.flatMap(({ restaurants }) =>
    restaurants.map(({ state }) => statusOf(state)),
  );
  return statusOrder.map((status) => {
    const count = inLand.filter((other) => other === status).length;
    return (
      count > 0 && (
        <StatusPill key={status} status={status}>
          {statuses[status].count(count)}
        </StatusPill>
      )
    );
  });
}

const typeIcons: Record<RestaurantType, LucideIcon> = {
  table: ConciergeBell,
  buffet: Soup,
  quick: ShoppingBag,
  lounge: Coffee,
  snacks: IceCreamCone,
  other: Store,
};

function RestaurantsByType({ types }: { types: TypeOnDay[] }) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-paper px-3.5">
      {types.map((group) => (
        <TypeGroup key={group.type} group={group} />
      ))}
    </div>
  );
}

function TypeGroup({ group: { type, restaurants, namesWithoutHours } }: { group: TypeOnDay }) {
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
      {namesWithoutHours.length > 0 && (
        <p className="pt-1 text-muted text-sm">
          No hours listed: <span className="text-ink">{namesWithoutHours.join(", ")}</span>
        </p>
      )}
    </div>
  );
}

function RestaurantRow({ restaurant: { name, state } }: { restaurant: RestaurantOnDay }) {
  const status = statusOf(state);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5">
      <span className="flex-1 basis-32">
        <span
          className={`block leading-snug ${status === "closed" ? "text-muted" : "font-semibold"}`}
        >
          {name}
        </span>{" "}
        <span className="block text-muted text-sm tabular-nums">{describe(state)}</span>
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
