import { formatParisTime } from "@planner/planning-engine";
import { Utensils } from "lucide-react";
import { useSyncExternalStore } from "react";
import { resortLive } from "../state/resort-live.ts";
import {
  type LandOnDay,
  type RestaurantOnDay,
  type RestaurantState,
  restaurantHours,
  restaurantsOnDay,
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
    return <p className="min-h-[52rem] desk:min-h-[49.5rem] text-muted">Checking opening hours</p>;
  const onDay =
    hours.status === "known" ? restaurantsOnDay(hours.restaurants, live, day, now) : null;
  if (hours.status === "unknown" || (!onDay && day === today))
    return <p className="text-muted">Restaurant opening hours are not available right now.</p>;
  if (!onDay)
    return (
      <p className="text-muted">
        No opening hours published for this day yet. Look again nearer the day.
      </p>
    );
  const { lands, withoutHours } = onDay;
  return (
    <div className="arrives">
      <FoldingList
        label="Restaurants by land"
        sections={lands.map((land) => ({
          id: land.name,
          title: land.name,
          summary: <Totals land={land} />,
          content: <RestaurantList restaurants={land.restaurants} />,
        }))}
      />
      <div className="space-y-2 border-line border-t pt-2.5 text-muted text-sm">
        {withoutHours > 0 && (
          <p>
            We have no opening hours for {withoutHours} other{" "}
            {withoutHours === 1 ? "place" : "places, mostly snack stands"}.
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
  return totals.map(({ kinds, tone, words }) => {
    const count = land.restaurants.filter(({ state }) => kinds.includes(state.kind)).length;
    return (
      count > 0 && (
        <Badge key={kinds.join()} tone={tone}>
          {words(count)}
        </Badge>
      )
    );
  });
}

function RestaurantList({ restaurants }: { restaurants: RestaurantOnDay[] }) {
  return (
    <ul className="rounded-2xl border border-line bg-paper px-3.5 py-2">
      {restaurants.map(({ id, name, state }) => (
        <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1">
          <span className="flex-1 basis-32 font-semibold">{name}</span>
          <span className="text-sm tabular-nums">{describe(state)}</span>
        </li>
      ))}
    </ul>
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
