import { formatParisTime } from "@planner/planning-engine";
import {
  Coffee,
  ConciergeBell,
  IceCreamCone,
  type LucideIcon,
  ShoppingBag,
  Soup,
  Store,
  Utensils,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { type RestaurantType, restaurantTypes } from "../data/restaurant-facts.ts";
import { resortLive } from "../state/resort-live.ts";
import {
  type LandOnDay,
  type RestaurantState,
  restaurantHours,
  restaurantsOnDay,
  type TypeOnDay,
} from "../state/restaurants.ts";
import { FoldingList } from "../ui/controls.tsx";
import { Badge, Section } from "../ui/layout.tsx";
import { useDay } from "./day-cards.tsx";

export function Restaurants() {
  const { today, day, label } = useDay();
  return (
    <Section title="Restaurants" icon={Utensils} action={label}>
      {day < today ? <p className="text-muted">This day has passed.</p> : <OpeningHours />}
    </Section>
  );
}

function OpeningHours() {
  const { now, today, day } = useDay();
  const hours = useSyncExternalStore(restaurantHours.subscribe, restaurantHours.current);
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  if (hours.status === "checking")
    return <p className="min-h-[69rem] desk:min-h-[66rem] text-muted">Checking opening hours</p>;
  const lands =
    hours.status === "known" ? restaurantsOnDay(hours.restaurants, live, day, now) : null;
  if (hours.status === "unknown" || (!lands && day === today))
    return <p className="text-muted">Restaurant opening hours are not available right now.</p>;
  if (!lands)
    return (
      <p className="text-muted">
        No opening hours published for this day yet. Look again nearer the day.
      </p>
    );
  const someHaveNoHours = lands.some(({ types }) =>
    types.some(({ namesWithoutHours }) => namesWithoutHours.length > 0),
  );
  return (
    <div className="arrives">
      <FoldingList
        label="Restaurants by land"
        sections={lands.map((land) => ({
          id: land.name,
          title: land.name,
          summary: <Totals land={land} />,
          content: <RestaurantsByType types={land.types} />,
        }))}
      />
      <div className="space-y-2 border-line border-t pt-2.5 text-muted text-sm">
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

const totals: {
  kinds: RestaurantState["kind"][];
  tone: "good" | "warn" | "bad" | "neutral";
  words: (count: number) => string;
}[] = [
  { kinds: ["refurbishment", "closed"], tone: "bad", words: (n) => `${n} closed all day` },
  { kinds: ["not-open-now"], tone: "bad", words: (n) => `${n} not open right now` },
  { kinds: ["finished"], tone: "warn", words: (n) => `${n} done for today` },
  { kinds: ["later"], tone: "neutral", words: (n) => `${n} ${n === 1 ? "opens" : "open"} later` },
  { kinds: ["open"], tone: "good", words: (n) => `${n} open now` },
  { kinds: ["planned"], tone: "good", words: (n) => `${n} due to open` },
];

function Totals({ land }: { land: LandOnDay }) {
  const restaurants = land.types.flatMap((group) => group.restaurants);
  return totals.map(({ kinds, tone, words }) => {
    const count = restaurants.filter(({ state }) => kinds.includes(state.kind)).length;
    return (
      count > 0 && (
        <Badge key={kinds.join()} tone={tone}>
          {words(count)}
        </Badge>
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
  const words = restaurantTypes.find((known) => known.type === type);
  return (
    <div className="py-3">
      <div className="flex gap-2.5">
        <Icon aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-accent" />
        <div>
          <h4 className="font-bold text-accent leading-snug">{words?.name}</h4>
          <p className="text-muted text-sm">{words?.meaning}</p>
        </div>
      </div>
      {restaurants.length > 0 && (
        <ul className="pt-1">
          {restaurants.map(({ id, name, state }) => (
            <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1">
              <span className="flex-1 basis-32 font-semibold">{name}</span>
              <span className="text-sm tabular-nums">{describe(state)}</span>
            </li>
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

function describe(state: RestaurantState): string {
  switch (state.kind) {
    case "refurbishment":
      return "Being refurbished";
    case "closed":
      return "Not due to open";
    case "not-open-now":
      return `Due to be open until ${formatParisTime(state.closesAt)}`;
    case "later":
      return `Opens ${formatParisTime(state.opensAt)}`;
    case "open":
      return `Until ${formatParisTime(state.closesAt)}`;
    case "finished":
      return `Closed at ${formatParisTime(state.closesAt)}`;
    case "planned":
      return `${formatParisTime(state.opensAt)} to ${formatParisTime(state.closesAt)}`;
  }
}
