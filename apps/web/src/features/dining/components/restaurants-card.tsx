import { formatParisTime, toMs } from "@planner/planning-engine";
import {
  Coffee,
  ConciergeBell,
  IceCreamCone,
  type LucideIcon,
  ShoppingBag,
  Store,
  Utensils,
} from "lucide-react";
import { Fragment, useState } from "react";
import { whenToEat } from "@/features/day-plan/components/day-adding.tsx";
import { useRestaurantsOn } from "@/features/dining/hooks/use-restaurants-on.ts";
import { useDay } from "@/features/resort/hooks/use-day.tsx";
import { HotelBadge } from "@/features/trips/components/hotel-art.tsx";
import { restaurantTypes } from "@/services/themeparks/catalog/restaurant-facts.ts";
import type { RestaurantType } from "@/services/themeparks/catalog/restaurant-list.ts";
import {
  hotelsByType,
  type LandOnDay,
  type RestaurantOnDay,
  type RestaurantState,
  type TypeOnDay,
  villageOnDay,
} from "@/services/themeparks/restaurants.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { FoldingList } from "@/shared/components/ui/disclosure.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { BuffetDish } from "./buffet-icon.ts";
import { RestaurantRow } from "./restaurant-row.tsx";
import { type Look, looks, noHoursListed, type Status, statusOf } from "./restaurant-status.tsx";
import { LookSwitch, useLook } from "./try-look.tsx";

export function Restaurants() {
  const { today, label } = useDay();
  return (
    <Section title="Restaurants" icon={Utensils} action={label}>
      <RestaurantsOn day={today} />
    </Section>
  );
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
      <LookSwitch />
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
  const look = useLook();
  const [isAdding, setAdding] = useState(false);
  return types.map(({ type, restaurants, withoutHours }, index) => {
    const { icon: Icon } = typeLooks[type];
    return (
      <div key={type} className="pt-3">
        {look === 4 && index === 0 && (
          <div className="grid pb-3">
            <Button
              variant={isAdding ? "primary" : "secondary"}
              onClick={() => setAdding(!isAdding)}
            >
              {isAdding ? "Done adding" : "Add a meal to your day"}
            </Button>
          </div>
        )}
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
              isAdding={isAdding}
            />
          ))}
          {withoutHours.map((place) => (
            <RestaurantRow
              key={place.id}
              place={place}
              status={saysNoHours ? noHoursListed : undefined}
              when={whenToEat(undefined, day, now)}
              isAdding={isAdding}
            />
          ))}
        </ul>
      </div>
    );
  });
}
