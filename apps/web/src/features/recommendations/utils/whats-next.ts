import {
  type Activity,
  type Appetite,
  addMinutes,
  type Commitment,
  explain,
  type Instant,
  type noOwnPicks,
  type Preferences,
  parisDate,
  type Recommendation,
  recommend,
  type Snapshot,
  toMs,
} from "@planner/planning-engine";
import { sampleSnapshot } from "@planner/planning-engine/fixtures";
import { usualQueueMinutes } from "@/features/rides/data/usual-queues.ts";
import { isLongClosed } from "@/features/rides/hooks/use-closures.ts";
import { parkIdsOn, type Trip } from "@/features/trips/utils/trip.ts";
import type { Sky, Weather } from "@/features/weather/state/weather.ts";
import { rideFacts, rideNames, UNCHECKED_RIDE } from "@/services/themeparks/catalog/ride-facts.ts";
import { feedIdByRide, parkByFeedId } from "@/services/themeparks/catalog/ride-feed.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import type { ParkHours } from "@/services/themeparks/park-hours.ts";
import type { Performance } from "@/services/themeparks/performances.ts";
import type { Queue, QueuesNow } from "@/services/themeparks/queues.ts";
import type { LandOnDay } from "@/services/themeparks/restaurants.ts";

/** What has been done today and what is coming up, with or without a trip. */
export type DaySoFar = {
  doneRideIds: string[];
  /** Rides and meals already chosen for today, so they are not suggested again. */
  plannedIds: string[];
  ateAt: Instant[];
  plans: Commitment[];
  lastRideId: string | null;
  /** What they said "Let's go" to, and the ride, restaurant or plan it stands for. */
  chosen: { entryId: string; id: string | null } | null;
};

export type WhatsNextInput = {
  now: Instant;
  hours: ParkHours;
  queues: QueuesNow;
  performances: Performance[];
  weather: Weather;
  lands: LandOnDay[];
  adultPriceOf: (restaurant: { id: string; name: string }) => number | null;
  /** Null without a saved trip. */
  trip: Trip | null;
  /** The live feed's ride ids. */
  favouriteIds: string[];
  /** What could be ridden today from the trip's wish list, under the live feed's ids. */
  wishes: { rideId: string; isForToday: boolean }[];
  day: DaySoFar;
  passedOver: string[];
  showingId: string | null;
  /** What they last said at a mealtime. Null once that wears off. */
  appetite: Appetite | null;
};

export type Decision = Recommendation["decision"];

export type WhatsNext = {
  result: Recommendation;
  headline: string;
  body: string;
  /** What "Other ideas" passes over. Null when there is nothing to swap. */
  id: string | null;
  /** The entry or booking in Your day that this is about, when it is not just an idea. */
  dayItemId: string | null;
  /** What to pass over to see something else, starting again once everything has been seen. */
  passOverNext: string[];
  /** At mealtimes, something to do beside a place to eat, or the other way round. */
  instead: Decision | null;
};

const RAIN_LASTS_AT_LEAST = 60;
const wetSkies: ReadonlySet<Sky> = new Set([
  "drizzle",
  "rain",
  "icy-rain",
  "snow",
  "thunder",
] satisfies Sky[]);

const anyone: Omit<Preferences, keyof typeof noOwnPicks> = {
  dislikedIds: [],
  excludedIds: [],
  maxWaitMinutes: 60,
  tired: false,
  avoidThrills: false,
  avoidOutdoors: false,
};

const toFeedIds = (rideIds: string[]) => rideIds.map((id) => feedIdByRide[id] ?? id);
const parkIdByName = new Map([...parkByFeedId.values()].map(({ id, name }) => [name, id]));
const areas: Snapshot["areas"] = [
  ...sampleSnapshot.areas,
  ...[...parkByFeedId.values()].map(({ id, name }) => ({ id, name, parkId: id })),
];
const areaIdByName = new Map(sampleSnapshot.areas.map(({ id, name }) => [name, id]));

const nameByArea = new Map(areas.map(({ id, name }) => [id, name]));
export const areaName = (id: string | null) => nameByArea.get(id ?? "") ?? null;
const parkOfArea = new Map(areas.map(({ id, parkId }) => [id, parkId]));
export const parkIdOfArea = (id: string) => parkOfArea.get(id);
export const parkIdOfLand = (land: string) =>
  parkIdByName.get(land) ?? parkOfArea.get(areaIdByName.get(land) ?? "");

const isRunning = ({ hours }: Snapshot["parks"][number], now: Instant) =>
  hours !== null && toMs(hours.opensAt) <= toMs(now) && toMs(now) < toMs(hours.closesAt);

/** Each park's current hours, or while it is closed its next ones, on days the ticket covers. */
function parksToday(hours: ParkHours, trip: Trip | null, now: Instant) {
  const isCovered = (parkId: string, day: string) =>
    trip === null || parkIdsOn(trip.plan, day).includes(parkId);
  const parks = [...parkByFeedId.values()].flatMap((park): Snapshot["parks"] => {
    const days =
      hours.status === "known"
        ? (hours.parks.find((schedule) => schedule.park.id === park.id)?.days ?? [])
        : [];
    if (days.length === 0)
      return isCovered(park.id, parisDate(now))
        ? [{ ...park, hours: null, earlyAccessFrom: null }]
        : [];
    const current = days.find(
      ({ opensAt, closesAt }) =>
        toMs(closesAt) > toMs(now) && isCovered(park.id, parisDate(opensAt)),
    );
    return current ? [{ ...park, hours: current, earlyAccessFrom: null }] : [];
  });
  const running = parks.filter((park) => isRunning(park, now));
  return { parks: running.length > 0 ? running : parks, isOpen: running.length > 0 };
}

function toActivity(id: string, parkId: string): Activity[] {
  const name = rideNames.get(id);
  const usualWaitMinutes = usualQueueMinutes.get(id);
  if (!name || usualWaitMinutes === undefined) return [];
  const { minHeightCm, kind } = rideFacts.get(id) ?? UNCHECKED_RIDE;
  const { areaId, exposure } = ridePlaces.get(id) ?? { areaId: parkId, exposure: "unknown" };
  return [
    {
      id,
      name,
      areaId,
      durationMinutes: null,
      exposure,
      intensity: kind === "thrill" ? "thrill" : "gentle",
      minHeightCm,
      usualWaitMinutes,
    },
  ];
}

const usualRides = [...usualQueueMinutes.keys()].flatMap((id) => {
  const parkId = parkOfArea.get(ridePlaces.get(id)?.areaId ?? "");
  return parkId ? toActivity(id, parkId) : [];
});

function conditionOf(ride: Queue, isOpen: boolean, now: Instant): Snapshot["conditions"][string] {
  if (isLongClosed(ride, now)) return { status: "closed", waitMinutes: null };
  if (!isOpen || ride.status === "refurbishment") return { status: "unknown", waitMinutes: null };
  return { status: ride.status, waitMinutes: ride.waitMinutes };
}

const services = { quick: "counter", buffet: "buffet", table: "table" } as const;

const openRestaurants = ({
  lands,
  adultPriceOf,
}: Pick<WhatsNextInput, "lands" | "adultPriceOf">): Snapshot["restaurants"] =>
  lands.flatMap(({ name: land, types }) => {
    const areaId = areaIdByName.get(land) ?? null;
    const parkId = parkOfArea.get(areaId ?? "") ?? parkIdByName.get(land);
    if (!parkId) return [];
    return types.flatMap(({ type, restaurants }) =>
      type === "quick" || type === "buffet" || type === "table"
        ? restaurants.flatMap(({ id, name, state }) =>
            state.kind === "open"
              ? [
                  {
                    id,
                    name,
                    parkId,
                    areaId,
                    service: services[type],
                    closesAt: state.closesAt,
                    adultPriceFrom: adultPriceOf({ id, name }),
                  },
                ]
              : [],
          )
        : [],
    );
  });

const performancesToday = (all: Performance[], now: Instant): Snapshot["performances"] => {
  const today = all.filter(({ startsAt }) => parisDate(startsAt) === parisDate(now));
  return today.map(({ code, kind, name, park, startsAt }) => ({
    id: `${code} ${startsAt}`,
    name: name.replace(/ presented by .*$/, ""),
    kind,
    parkId: parkIdByName.get(park ?? "") ?? null,
    startsAt,
    isLastToday: !today.some(
      (other) => other.code === code && toMs(other.startsAt) > toMs(startsAt),
    ),
  }));
};

type Repeats = "no-repeats" | "repeats";

const hiddenIds = ({ doneRideIds, plannedIds }: DaySoFar, repeats: Repeats) =>
  repeats === "repeats" ? plannedIds : [...plannedIds, ...doneRideIds];

function dayItemIdOf({ decision, stage }: Recommendation, { chosen }: DaySoFar): string | null {
  if (decision.kind === "head-to-booking") return decision.route.commitment.id;
  if (decision.kind === "under-way") return decision.commitment.id;
  return stage === "next-stop" ? (chosen?.entryId ?? null) : null;
}

function toSnapshot(input: WhatsNextInput, repeats: Repeats): Snapshot {
  const { now, hours, queues, performances, weather, trip, day, passedOver } = input;
  const { parks, isOpen } = parksToday(hours, trip, now);
  const rides = queues.status === "known" ? queues.rides : [];
  const known = rides.flatMap((ride) => (ride.parkId ? toActivity(ride.id, ride.parkId) : []));
  const measuredAt =
    queues.status === "known" && isOpen ? Math.min(queues.checkedAt, toMs(now)) : null;
  return {
    now,
    currentAreaId: null,
    lastAreaId: ridePlaces.get(day.lastRideId ?? "")?.areaId ?? null,
    parks,
    ticketedParkIds: parks.map(({ id }) => id),
    areas,
    activities: known.length > 0 || !isOpen ? known : usualRides,
    waitsObservedAt: measuredAt === null ? null : new Date(measuredAt).toISOString(),
    conditions: Object.fromEntries(rides.map((ride) => [ride.id, conditionOf(ride, isOpen, now)])),
    travel: [],
    party: trip?.plan.party ?? [],
    commitments: isOpen ? day.plans : [],
    performances: isOpen ? performancesToday(performances, now) : [],
    restaurants: openRestaurants(input),
    ateAt: day.ateAt,
    completedCommitmentIds: passedOver,
    completedActivityIds: day.doneRideIds,
    skippedActivityIds: isOpen ? [...passedOver, ...hiddenIds(day, repeats)] : [],
    weather:
      weather.status === "known"
        ? {
            status: "known",
            rain: wetSkies.has(weather.sky)
              ? { from: now, until: addMinutes(now, RAIN_LASTS_AT_LEAST) }
              : null,
            observedAt: new Date(Math.min(weather.measuredAt, toMs(now))).toISOString(),
          }
        : { status: "unknown" },
  };
}

function preferencesOf({ trip, favouriteIds, wishes }: WhatsNextInput): Preferences {
  const { excludedIds, dislikedIds, ...others } = trip?.plan.preferences ?? anyone;
  return {
    ...others,
    favouriteIds,
    wishedIds: wishes.map(({ rideId }) => rideId),
    wishedTodayIds: wishes.filter(({ isForToday }) => isForToday).map(({ rideId }) => rideId),
    excludedIds: toFeedIds(excludedIds),
    dislikedIds: toFeedIds(dislikedIds),
  };
}

function idOf({ decision }: Recommendation): string | null {
  switch (decision.kind) {
    case "activity":
      return decision.ranked[0].activity.id;
    case "performance":
      return decision.performance.id;
    case "meal":
      return decision.restaurant.id;
    case "head-to-booking":
      return decision.route.commitment.id;
    case "under-way":
      return decision.commitment.id;
    case "waits-unknown":
      return decision.options[0]?.activity.id ?? null;
    default:
      return null;
  }
}

type Standing = 0 | 1 | 2;

/** Whether an answer is a real pick (2), a second best (1) or a dead end (0). */
function standingOf({ decision }: Recommendation): Standing {
  switch (decision.kind) {
    case "activity":
      return decision.ranked[0].feasible ? 2 : 1;
    case "performance":
    case "meal":
    case "under-way":
    case "parks-closed":
      return 2;
    case "head-to-booking":
    case "waits-unknown":
      return 1;
    default:
      return 0;
  }
}

const isRide = (id: string) => rideNames.has(id);

type Answer = Omit<WhatsNext, "instead">;

function answer(input: WhatsNextInput, repeats: Repeats = "no-repeats"): Answer {
  const { showingId, passedOver, day, appetite } = input;
  const snapshot = toSnapshot(input, repeats);
  const isShowing =
    showingId !== null && ![...passedOver, ...hiddenIds(day, repeats)].includes(showingId);
  const result = recommend(snapshot, preferencesOf(input), {
    showingId: isShowing ? showingId : null,
    chosenId: day.chosen?.id ?? null,
    appetite,
  });
  const id = idOf(result);
  return {
    result,
    ...explain(result, snapshot),
    id,
    dayItemId: dayItemIdOf(result, day),
    passOverNext: id ? [...passedOver.filter((other) => other !== id), id] : passedOver,
  };
}

/** Everything on offer today with other wishes, such as staying dry, and nothing passed over. */
export function considerAll(
  input: WhatsNextInput,
  wishes: Partial<Preferences> = {},
  repeats: Repeats = "no-repeats",
): Recommendation {
  const open = { ...input, passedOver: [] };
  return recommend(toSnapshot(open, repeats), { ...preferencesOf(open), ...wishes });
}

function bestAnswer(input: WhatsNextInput): Answer | null {
  const { passedOver, day } = input;
  const best = (a: Answer, b: Answer) => (standingOf(b.result) > standingOf(a.result) ? b : a);
  const first = answer(input);
  if (standingOf(first.result) === 2 || passedOver.length + day.doneRideIds.length === 0)
    return standingOf(first.result) === 0 && input.hours.status !== "known" ? null : first;

  // Every good ride has been done or passed over, so go round again, leaving the last one until later.
  const others = passedOver.filter((id) => !isRide(id));
  const last = passedOver.findLast(isRide);
  const rounds: [string[], Repeats][] = [
    [[...others, ...(last ? [last] : [])], "no-repeats"],
    [others, "no-repeats"],
    [others, "repeats"],
    [[], "repeats"],
  ];
  const again = rounds
    .map(([ids, repeats]) => answer({ ...input, passedOver: ids, showingId: null }, repeats))
    .reduce(best, first);
  return standingOf(again.result) === 0 && input.hours.status !== "known" ? null : again;
}

const isIdea = ({ kind }: Decision) => kind === "activity" || kind === "performance";

/** The pick from the other side of "are you hungry?". Null outside mealtimes, or once they have eaten. */
function insteadOf({ result: { decision, stage } }: Answer, input: WhatsNextInput) {
  const isMeal = decision.kind === "meal";
  if (stage !== "suggestion" || !(isMeal || isIdea(decision))) return null;
  const other = bestAnswer({
    ...input,
    showingId: null,
    appetite: isMeal ? "not-hungry" : "hungry",
  })?.result.decision;
  return other && (isMeal ? isIdea(other) : other.kind === "meal") ? other : null;
}

/** The one place the live feeds become planner input. Null when nothing useful is known. */
export function whatsNext(input: WhatsNextInput): WhatsNext | null {
  const next = bestAnswer(input);
  return next && { ...next, instead: insteadOf(next, input) };
}
