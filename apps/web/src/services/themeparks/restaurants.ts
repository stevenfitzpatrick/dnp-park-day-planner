import {
  addMinutes,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { hotelsWithRestaurants } from "./catalog/hotel-restaurants.ts";
import { landNames, restaurantFacts, restaurantTypes } from "./catalog/restaurant-facts.ts";
import {
  DISNEY_VILLAGE,
  type ListedRestaurant,
  type RestaurantType,
  villageRestaurants,
} from "./catalog/restaurant-list.ts";
import { SOON_MINUTES } from "./park-hours.ts";
import type { ResortLive } from "./resort-live.ts";
import { type OpenPeriod, parseRideHours, readOpenPeriods } from "./ride-hours.ts";

const API = "https://api.themeparks.wiki/v1/entity";
const RESORT = `${API}/e8d0207f-da8a-4048-bec8-117aa946b2c2`;
const MINUTES_FOR_THE_FEED_TO_SAY_OPEN = 15;

type RestaurantPlace = { id: string; name: string; land: string; type: RestaurantType };
type Restaurant = RestaurantPlace & { periods: OpenPeriod[] };
type KnownList = { status: "known"; places: RestaurantPlace[]; measuredAt: number };
type KnownRestaurants = {
  status: "known";
  restaurants: Restaurant[];
  missingNames: string[];
  measuredAt: number;
};
export type RestaurantHours = Live<KnownRestaurants>;

export type RestaurantStatus = "open" | "closed" | "refurbishment";
export type RestaurantStatuses = ReadonlyMap<string, RestaurantStatus>;

export type RestaurantState =
  | { kind: "refurbishment" | "closed" }
  | { kind: "not-open-now" | "open" | "finished"; closesAt: Instant }
  | { kind: "soon" | "later"; opensAt: Instant }
  | { kind: "planned"; opensAt: Instant; closesAt: Instant };
export type RestaurantOnDay = { id: string; name: string; state: RestaurantState };
export type TypeOnDay = {
  type: RestaurantType;
  restaurants: RestaurantOnDay[];
  withoutHours: { id: string; name: string }[];
};
export type LandOnDay = { name: string; types: TypeOnDay[]; hasHours: boolean };

const kindOrder: Record<RestaurantState["kind"], number> = {
  open: 0,
  planned: 1,
  soon: 2,
  later: 3,
  "not-open-now": 4,
  finished: 5,
  closed: 6,
  refurbishment: 7,
};

const statusByFeedWord: ReadonlyMap<string, RestaurantStatus> = new Map([
  ["OPERATING", "open"],
  ["CLOSED", "closed"],
  ["DOWN", "closed"],
  ["REFURBISHMENT", "refurbishment"],
]);
const liveRestaurantSchema = z.object({
  entityType: z.literal("RESTAURANT"),
  id: z.string(),
  status: z.string(),
});

export function readRestaurantStatuses(liveData: unknown[]): RestaurantStatuses {
  return new Map(
    liveData.flatMap((entry) => {
      const { data } = liveRestaurantSchema.safeParse(entry);
      const status = statusByFeedWord.get(data?.status ?? "");
      return data && status ? [[data.id, status] as const] : [];
    }),
  );
}

export type RestaurantPeriods = ReadonlyMap<string, OpenPeriod[]>;

const liveHoursSchema = z.object({
  entityType: z.literal("RESTAURANT"),
  id: z.string(),
  operatingHours: z.array(z.looseObject({ type: z.string() })),
});

export function readRestaurantPeriods(liveData: unknown[]): RestaurantPeriods {
  return new Map(
    liveData.flatMap((entry) => {
      const { data } = liveHoursSchema.safeParse(entry);
      const periods = readOpenPeriods(
        data?.operatingHours.map(({ type, startTime, endTime }) => ({
          type,
          openingTime: startTime,
          closingTime: endTime,
        })) ?? [],
      );
      return data && periods ? [[data.id, periods] as const] : [];
    }),
  );
}

const childrenSchema = z.object({
  children: z.array(
    z.looseObject({
      id: z.string(),
      name: z.string().min(1),
      entityType: z.string(),
      parentId: z.string().nullish(),
    }),
  ),
});
const answersSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    land: z.string(),
    type: z.enum(restaurantTypes.map(({ type }) => type)),
    schedule: z.unknown(),
  }),
);

const withoutSubtitle = (name: string) => name.replace(/ [–-] .+$/, "");

function readRestaurantList(body: unknown): RestaurantPlace[] | null {
  const feed = childrenSchema.safeParse(body);
  if (!feed.success) return null;
  return feed.data.children.flatMap(({ id, name, entityType, parentId }) => {
    const facts = restaurantFacts(id, parentId ?? "");
    return entityType === "RESTAURANT" && facts
      ? [{ id, name: withoutSubtitle(name), ...facts }]
      : [];
  });
}

export function parseRestaurantList(body: unknown, now: number): KnownList | Unknown {
  const places = readRestaurantList(body);
  return places?.length ? { status: "known", places, measuredAt: now } : UNKNOWN;
}

export async function askForRestaurantHours(ask: (url: string) => Promise<unknown>) {
  const restaurants = readRestaurantList(await ask(`${RESORT}/children`)) ?? [];
  return Promise.all(
    restaurants.map(async (restaurant) => ({
      ...restaurant,
      schedule: await ask(`${API}/${encodeURIComponent(restaurant.id)}/schedule`).catch(() => null),
    })),
  );
}

export function parseRestaurantHours(body: unknown, now: number): KnownRestaurants | Unknown {
  const answers = answersSchema.safeParse(body);
  if (!answers.success) return UNKNOWN;
  const read = answers.data.map(({ schedule, ...restaurant }) => ({
    restaurant,
    hours: parseRideHours(schedule, now),
  }));
  const restaurants = read.flatMap(({ restaurant, hours }) =>
    hours.status === "known" ? [{ ...restaurant, periods: hours.periods }] : [],
  );
  if (restaurants.length === 0) return UNKNOWN;
  return {
    status: "known",
    restaurants,
    missingNames: read.flatMap(({ restaurant, hours }) =>
      hours.status === "known" ? [] : [restaurant.name],
    ),
    measuredAt: now,
  };
}

export const restaurantList = createLiveStore({
  url: `${RESORT}/children`,
  refreshEveryMinutes: 60,
  keepForMinutes: 12 * 60,
  parse: parseRestaurantList,
});

/** The live feed lists today's hours, which saves asking for each restaurant's own schedule. */
export const liveFeedHasHoursFor = (live: ResortLive, day: string): boolean =>
  live.status === "known" &&
  [...live.restaurantPeriods.values()].some((periods) =>
    periods.some(({ opensAt }) => parisDate(opensAt) === day),
  );

export const hoursFromLiveFeed = (
  list: Live<KnownList>,
  { restaurantPeriods }: Pick<Extract<ResortLive, { status: "known" }>, "restaurantPeriods">,
): RestaurantHours =>
  list.status === "known"
    ? {
        status: "known",
        restaurants: list.places.map((place) => ({
          ...place,
          periods: restaurantPeriods.get(place.id) ?? [],
        })),
        missingNames: [],
        measuredAt: list.measuredAt,
      }
    : list;

export const restaurantHours = createLiveStore({
  url: askForRestaurantHours,
  refreshEveryMinutes: 60,
  keepForMinutes: 12 * 60,
  parse: parseRestaurantHours,
});

function stateToday(
  periods: OpenPeriod[],
  now: Instant,
  isReportedClosed: (since: Instant) => boolean,
): RestaurantState {
  const running = periods.find(
    ({ opensAt, closesAt }) => toMs(opensAt) <= toMs(now) && toMs(now) < toMs(closesAt),
  );
  if (running)
    return {
      kind: isReportedClosed(running.opensAt) ? "not-open-now" : "open",
      closesAt: running.closesAt,
    };
  const today = periods
    .filter(({ opensAt }) => parisDate(opensAt) === parisDate(now))
    .toSorted((a, b) => toMs(a.opensAt) - toMs(b.opensAt));
  const next = today.find(({ opensAt }) => toMs(opensAt) > toMs(now));
  if (next)
    return {
      kind: minutesBetween(now, next.opensAt) <= SOON_MINUTES ? "soon" : "later",
      opensAt: next.opensAt,
    };
  const last = today.at(-1);
  return last ? { kind: "finished", closesAt: last.closesAt } : { kind: "closed" };
}

function stateLater(periods: OpenPeriod[], day: string): RestaurantState {
  const onDay = periods
    .filter(({ opensAt }) => parisDate(opensAt) === day)
    .toSorted((a, b) => toMs(a.opensAt) - toMs(b.opensAt));
  const [first] = onDay;
  const last = onDay.at(-1);
  return first && last
    ? { kind: "planned", opensAt: first.opensAt, closesAt: last.closesAt }
    : { kind: "closed" };
}

const timeOf = (state: RestaurantState) =>
  "opensAt" in state ? toMs(state.opensAt) : "closesAt" in state ? toMs(state.closesAt) : 0;

const openFirst = (a: RestaurantOnDay, b: RestaurantOnDay) =>
  kindOrder[a.state.kind] - kindOrder[b.state.kind] ||
  timeOf(a.state) - timeOf(b.state) ||
  a.name.localeCompare(b.name);

export function restaurantsOnDay(
  restaurants: Restaurant[],
  live: ResortLive,
  day: string,
  now: Instant,
): LandOnDay[] | null {
  const isPublished = restaurants.some(({ periods }) =>
    periods.some(({ opensAt }) => parisDate(opensAt) === day),
  );
  if (!isPublished) return null;

  const isToday = day === parisDate(now);
  const statusOf = (id: string) => (live.status === "known" ? live.restaurants.get(id) : undefined);
  const isReportedClosed = (id: string) => (since: Instant) =>
    live.status === "known" &&
    statusOf(id) === "closed" &&
    live.measuredAt >= toMs(addMinutes(since, MINUTES_FOR_THE_FEED_TO_SAY_OPEN));

  const stateOf = ({ id, periods }: Restaurant): RestaurantState | null => {
    const isBeingRefurbished = statusOf(id) === "refurbishment";
    if (isBeingRefurbished && (isToday || periods.length === 0)) return { kind: "refurbishment" };
    if (periods.length === 0)
      return isToday && statusOf(id) === "closed" ? { kind: "closed" } : null;
    return isToday ? stateToday(periods, now, isReportedClosed(id)) : stateLater(periods, day);
  };

  const typesIn = (land: string) =>
    restaurantTypes.flatMap(({ type }): TypeOnDay[] => {
      const places = restaurants
        .filter((restaurant) => restaurant.land === land && restaurant.type === type)
        .map((restaurant) => ({ ...restaurant, state: stateOf(restaurant) }));
      const listed = places.flatMap(({ id, name, state }) => (state ? [{ id, name, state }] : []));
      const withoutHours = places
        .flatMap(({ id, name, state }) => (state ? [] : [{ id, name }]))
        .sort((a, b) => a.name.localeCompare(b.name));
      return places.length > 0 ? [{ type, restaurants: listed.sort(openFirst), withoutHours }] : [];
    });

  return landNames
    .map((name) => ({ name, types: typesIn(name), hasHours: true }))
    .filter(({ types }) => types.length > 0);
}

const typedInPlace = ({ name }: ListedRestaurant) => ({ id: name, name });

export function villageOnDay(day: string): LandOnDay {
  const isShut = ({ closedBefore = "" }: { closedBefore?: string }) => day < closedBefore;
  const types = restaurantTypes.flatMap(({ type }): TypeOnDay[] => {
    const places = villageRestaurants.filter((place) => place.type === type);
    return places.length === 0
      ? []
      : [
          {
            type,
            restaurants: places
              .filter(isShut)
              .map((place) => ({ ...typedInPlace(place), state: { kind: "refurbishment" } })),
            withoutHours: places.filter((place) => !isShut(place)).map(typedInPlace),
          },
        ];
  });
  return { name: DISNEY_VILLAGE, types, hasHours: false };
}

export function closedAllDay(lands: LandOnDay[] | null, live: ResortLive, today: string) {
  const reported = live.status === "known" ? [...live.restaurants] : [];
  const listed = [...(lands ?? []), villageOnDay(today)].flatMap(({ types }) =>
    types.flatMap(({ restaurants }) => restaurants),
  );
  return new Set([
    ...reported.flatMap(([id, status]) => (status === "refurbishment" ? [id] : [])),
    ...listed.flatMap(({ id, state: { kind } }) =>
      kind === "closed" || kind === "refurbishment" ? [id] : [],
    ),
  ]);
}

export const hotelsByType = hotelsWithRestaurants.map(({ hotel, places }) => ({
  hotel,
  count: places.length,
  types: restaurantTypes.flatMap(({ type }): TypeOnDay[] => {
    const ofType = places.filter((place) => place.type === type);
    return ofType.length > 0
      ? [{ type, restaurants: [], withoutHours: ofType.map(typedInPlace) }]
      : [];
  }),
}));
