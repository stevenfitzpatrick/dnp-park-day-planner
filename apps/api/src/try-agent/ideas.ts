import {
  addMinutes,
  type Evaluation,
  explain,
  formatParisTime,
  type Instant,
  type Performance,
  type Preferences,
  parisDate,
  parisTimeToInstant,
  type Restaurant,
  recommend,
  type Snapshot,
  toMs,
} from "@planner/planning-engine";
import { z } from "zod";

const reasonSchema = z.object({
  about: z.enum(["place", "height", "plan", "time", "food"]),
  words: z.string(),
});
export type Reason = z.infer<typeof reasonSchema>;

const ideaSchema = z.object({
  id: z.string(),
  kind: z.enum(["ride", "meal", "show"]),
  placeId: z.string(),
  name: z.string(),
  area: z.string().nullable(),
  waitMinutes: z.number().nullable(),
  startsAt: z.string().nullable(),
  priceFrom: z.number().nullable(),
  reasons: z.array(reasonSchema),
});
export type Idea = z.infer<typeof ideaSchema>;

export const foundSchema = z.object({
  ideas: z.array(ideaSchema),
  /** Why there is nothing to suggest, in the planner's own words. */
  whyNone: z.string().nullable(),
  nextPlan: z.object({ title: z.string(), startsAt: z.string() }).nullable(),
});
export type Found = z.infer<typeof foundSchema>;

export type Facts = { snapshot: Snapshot; preferences: Preferences };

export type RideWish = {
  gentle: boolean;
  indoors: boolean;
  maxWaitMinutes: number | null;
};

const HOW_MANY = 3;

const nameOfArea = ({ areas }: Snapshot, id: string | null) =>
  areas.find((area) => area.id === id)?.name ?? null;

const nextPlanOf = ({ snapshot }: Facts): Found["nextPlan"] => {
  const next = snapshot.commitments
    .filter(({ startsAt }) => toMs(startsAt) > toMs(snapshot.now))
    .toSorted((a, b) => toMs(a.startsAt) - toMs(b.startsAt))[0];
  return next ? { title: next.title, startsAt: next.startsAt } : null;
};

const plainName = (title: string) => title.replace(/^Dinner at /, "");

const freeUntil = (plan: Found["nextPlan"]): Reason[] =>
  plan
    ? [
        {
          about: "plan",
          words: `Fits before ${plainName(plan.title)} at ${formatParisTime(plan.startsAt)}`,
        },
      ]
    : [];

const placeWords = { indoor: "Indoors", outdoor: "Outdoors", unknown: null };

function heightWords(minimum: Evaluation["activity"]["minHeightCm"]): string | null {
  if (minimum === null) return "No minimum height";
  return minimum === "unknown" ? null : `${minimum} cm or taller`;
}

function rideIdea(facts: Facts, { activity, waitMinutes }: Evaluation): Idea {
  const place = placeWords[activity.exposure];
  const height = heightWords(activity.minHeightCm);
  return {
    id: activity.id,
    kind: "ride",
    placeId: activity.id,
    name: activity.name,
    area: nameOfArea(facts.snapshot, activity.areaId),
    waitMinutes,
    startsAt: null,
    priceFrom: null,
    reasons: [
      ...(place ? [{ about: "place" as const, words: place }] : []),
      ...(height ? [{ about: "height" as const, words: height }] : []),
      ...freeUntil(nextPlanOf(facts)),
    ],
  };
}

export function findRides(facts: Facts, wish: RideWish, howMany = HOW_MANY): Found {
  const { preferences } = facts;
  const snapshot = { ...facts.snapshot, performances: [], restaurants: [] };
  const result = recommend(snapshot, {
    ...preferences,
    avoidThrills: preferences.avoidThrills || wish.gentle,
    avoidOutdoors: preferences.avoidOutdoors || wish.indoors,
    maxWaitMinutes: wish.maxWaitMinutes ?? preferences.maxWaitMinutes,
  });
  const nextPlan = nextPlanOf(facts);
  const ranked = result.decision.kind === "activity" ? result.decision.ranked : [];
  const suited = ranked.filter(
    ({ feasible, activity }) => feasible && (!wish.indoors || activity.exposure === "indoor"),
  );
  if (suited.length > 0)
    return {
      ideas: suited.slice(0, howMany).map((ride) => rideIdea(facts, ride)),
      whyNone: null,
      nextPlan,
    };
  const { headline, body } = explain(result, snapshot);
  return {
    ideas: [],
    whyNone:
      result.decision.kind === "activity"
        ? "No open ride suits that right now."
        : `${headline}. ${body}`,
    nextPlan,
  };
}

const serviceWords = {
  counter: "Quick service, no booking needed",
  buffet: "Buffet. Ask at the door",
  table: "Table service. Ask at the door",
};

const mealIdea = ({ snapshot }: Facts, restaurant: Restaurant, startsAt: Instant | null): Idea => ({
  id: restaurant.id,
  kind: "meal",
  placeId: restaurant.id,
  name: restaurant.name,
  area: nameOfArea(snapshot, restaurant.areaId ?? restaurant.parkId),
  waitMinutes: null,
  startsAt,
  priceFrom: restaurant.adultPriceFrom,
  reasons: [
    { about: "food", words: serviceWords[restaurant.service] },
    { about: "time", words: `Open until ${formatParisTime(restaurant.closesAt)}` },
  ],
});

const ALWAYS_LUNCH_TIME = "12:30";
const EATING_MINUTES = 55;

/** The planner only suggests meals at mealtimes, so an early or late ask is ranked as if it were lunch. */
export function findFood(facts: Facts, howMany = HOW_MANY): Found {
  const { snapshot, preferences } = facts;
  const lastOrders = toMs(addMinutes(snapshot.now, EATING_MINUTES));
  const mealtime = {
    ...snapshot,
    now: parisTimeToInstant(parisDate(snapshot.now), ALWAYS_LUNCH_TIME),
    activities: [],
    performances: [],
    commitments: [],
    ateAt: [],
    restaurants: snapshot.restaurants.filter(({ closesAt }) => toMs(closesAt) >= lastOrders),
    skippedActivityIds: snapshot.skippedActivityIds.filter(
      (id) => !["lunch", "dinner"].includes(id),
    ),
  };
  const pick = (left: number, passed: string[]): Restaurant[] => {
    const { decision } = recommend(
      { ...mealtime, skippedActivityIds: [...mealtime.skippedActivityIds, ...passed] },
      preferences,
    );
    if (left === 0 || decision.kind !== "meal") return [];
    return [decision.restaurant, ...pick(left - 1, [...passed, decision.restaurant.id])];
  };
  const picked = pick(howMany, []);
  return {
    ideas: picked.map((restaurant) => mealIdea(facts, restaurant, null)),
    whyNone: picked.length > 0 ? null : "I can't see anywhere open to eat right now.",
    nextPlan: nextPlanOf(facts),
  };
}

const showWords = {
  show: null,
  parade: "Go early for a good view",
  fireworks: "Find a spot early",
};
const SET_OFF_MINUTES = 15;

function showIdea(
  facts: Facts,
  { id, name, kind, parkId, startsAt, isLastToday }: Performance,
): Idea {
  const tip = showWords[kind];
  return {
    id,
    kind: "show",
    placeId: id.split(" ")[0] ?? id,
    name,
    area: nameOfArea(facts.snapshot, parkId),
    waitMinutes: null,
    startsAt,
    priceFrom: null,
    reasons: [
      { about: "time", words: `Starts at ${formatParisTime(startsAt)}` },
      ...(isLastToday ? [{ about: "time" as const, words: "The last time today" }] : []),
      ...(tip ? [{ about: "place" as const, words: tip }] : []),
    ],
  };
}

/** Asks the planner about each performance as if it were nearly time to set off for it. */
function showsThatFit(facts: Facts): Performance[] {
  const { snapshot, preferences } = facts;
  return snapshot.performances
    .filter(({ startsAt }) => toMs(startsAt) > toMs(addMinutes(snapshot.now, SET_OFF_MINUTES)))
    .toSorted((a, b) => toMs(a.startsAt) - toMs(b.startsAt))
    .filter((performance) => {
      const { decision } = recommend(
        {
          ...snapshot,
          now: addMinutes(performance.startsAt, -SET_OFF_MINUTES),
          activities: [],
          restaurants: [],
          performances: [performance],
        },
        preferences,
      );
      return decision.kind === "performance";
    });
}

const oncePerShow = (performances: Performance[]) =>
  [...new Map(performances.toReversed().map((p) => [p.name, p])).values()].toReversed();

export function findShows(facts: Facts, howMany = HOW_MANY): Found {
  const shows = oncePerShow(showsThatFit(facts)).slice(0, howMany);
  return {
    ideas: shows.map((show) => showIdea(facts, show)),
    whyNone: shows.length > 0 ? null : "No shows left today that fit around your plans.",
    nextPlan: nextPlanOf(facts),
  };
}

const DINNER = "18:30";

function dinnerIdea(facts: Facts): Idea[] {
  const { snapshot, preferences } = facts;
  const at = parisTimeToInstant(parisDate(snapshot.now), DINNER);
  if (toMs(at) <= toMs(snapshot.now)) return [];
  const { decision } = recommend(
    { ...snapshot, now: at, activities: [], performances: [] },
    preferences,
  );
  return decision.kind === "meal" ? [mealIdea(facts, decision.restaurant, at)] : [];
}

const spectacles = { fireworks: 2, parade: 1, show: 0 };

export function planEvening(facts: Facts, pace: "slow" | "busy"): Found {
  const isSlow = pace === "slow";
  const rides = findRides(
    facts,
    { gentle: isSlow, indoors: false, maxWaitMinutes: null },
    isSlow ? 1 : 2,
  );
  const shows = oncePerShow(showsThatFit(facts))
    .toSorted((a, b) => spectacles[b.kind] - spectacles[a.kind])
    .slice(0, isSlow ? 1 : 2);
  const ideas = [
    ...rides.ideas,
    ...[...dinnerIdea(facts), ...shows.map((show) => showIdea(facts, show))].toSorted(
      (a, b) => toMs(a.startsAt ?? "") - toMs(b.startsAt ?? ""),
    ),
  ];
  return {
    ideas,
    whyNone: ideas.length > 0 ? null : rides.whyNone,
    nextPlan: nextPlanOf(facts),
  };
}
