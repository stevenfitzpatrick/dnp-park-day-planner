import type { PlannerConfig } from "./config.ts";
import { fitsBefore, nearbyPoints } from "./evaluate.ts";
import {
  type Commitment,
  type Meal,
  mealSchema,
  type Performance,
  type Restaurant,
  type Snapshot,
} from "./model.ts";
import type { Decision } from "./recommend.ts";
import { addMinutes, type Instant, minutesBetween, parisDate, parisTimeToInstant } from "./time.ts";

type Suggestion = {
  decision: Decision;
  score: number;
  /** Worth interrupting for, because it won't wait. */
  isDue: boolean;
  isShowing: boolean;
};

export function bestPerformance(
  snapshot: Snapshot,
  config: PlannerConfig,
  commitment: Commitment | null,
  showingId: string | null,
): Suggestion | null {
  const suggest = (performance: Performance): Suggestion[] => {
    const { id, kind, parkId, startsAt, isLastToday } = performance;
    const { fromMinutes, untilMinutes, score } = config.performances[kind];
    const startsInMinutes = minutesBetween(snapshot.now, startsAt);
    const isPossible =
      startsInMinutes <= fromMinutes &&
      startsInMinutes >= (id === showingId ? 1 : untilMinutes) &&
      parkId !== null &&
      snapshot.ticketedParkIds.includes(parkId) &&
      !snapshot.skippedActivityIds.includes(id) &&
      fitsBefore(
        snapshot.now,
        startsInMinutes + config.allowance.performanceMinutes,
        commitment,
        config,
      );
    return isPossible
      ? [
          {
            decision: { kind: "performance", performance, startsInMinutes },
            score: score + (kind === "show" && isLastToday ? config.lastShowOfTheDay : 0),
            isDue: kind !== "show",
            isShowing: id === showingId,
          },
        ]
      : [];
  };
  return (
    snapshot.performances
      .flatMap(suggest)
      .sort(
        (a, b) =>
          Number(b.isDue) - Number(a.isDue) ||
          Number(b.isShowing) - Number(a.isShowing) ||
          b.score - a.score,
      )[0] ?? null
  );
}

const mealTimes = ({ now }: Snapshot, config: PlannerConfig, meal: Meal) => {
  const { from, until } = config.meals[meal];
  const today = parisDate(now);
  return { from: parisTimeToInstant(today, from), until: parisTimeToInstant(today, until) };
};

const isWithin = (at: Instant, from: Instant, until: Instant) =>
  minutesBetween(from, at) >= 0 && minutesBetween(at, until) >= 0;

/** Which meal eating around now counts as, if any. */
export function mealAround(snapshot: Snapshot, config: PlannerConfig): Meal | null {
  const margin = config.mealMarginMinutes;
  const meal = mealSchema.options.find((option) => {
    const { from, until } = mealTimes(snapshot, config, option);
    return isWithin(snapshot.now, addMinutes(from, -margin), addMinutes(until, margin));
  });
  return meal ?? null;
}

/** Everywhere there is still time to eat, best first, whatever the hour. */
export function rankRestaurants(
  snapshot: Snapshot,
  config: PlannerConfig,
  commitment: Commitment | null,
): Restaurant[] {
  const { allowance, weights } = config;
  if (!fitsBefore(snapshot.now, allowance.mealMinutes, commitment, config)) return [];
  const eatingMinutes = allowance.walkMinutes + allowance.mealMinutes;
  const score = ({ areaId }: Restaurant) => nearbyPoints(snapshot, weights, areaId);
  const services = ["counter", "buffet", "table"];
  return snapshot.restaurants
    .filter(
      ({ id, parkId, closesAt }) =>
        snapshot.ticketedParkIds.includes(parkId) &&
        !snapshot.skippedActivityIds.includes(id) &&
        minutesBetween(snapshot.now, closesAt) >= eatingMinutes,
    )
    .sort(
      (a, b) =>
        services.indexOf(a.service) - services.indexOf(b.service) ||
        score(b) - score(a) ||
        (a.adultPriceFrom ?? Number.MAX_SAFE_INTEGER) -
          (b.adultPriceFrom ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name, "en"),
    );
}

/** What is still to come today and clear of every booking, soonest first. */
export function performancesAhead(snapshot: Snapshot, { allowance }: PlannerConfig): Performance[] {
  const isClear = ({ startsAt }: Performance) =>
    snapshot.commitments.every((commitment) => {
      const { id, durationMinutes, arrivalBufferMinutes } = commitment;
      if (snapshot.completedCommitmentIds.includes(id)) return true;
      const startsAfter = minutesBetween(startsAt, commitment.startsAt);
      const { walkMinutes, performanceMinutes } = allowance;
      return (
        startsAfter >= performanceMinutes + walkMinutes + arrivalBufferMinutes ||
        -startsAfter >= durationMinutes + walkMinutes
      );
    });
  return snapshot.performances
    .filter(
      (performance) =>
        minutesBetween(snapshot.now, performance.startsAt) > 0 &&
        performance.parkId !== null &&
        snapshot.ticketedParkIds.includes(performance.parkId) &&
        !snapshot.skippedActivityIds.includes(performance.id) &&
        isClear(performance),
    )
    .sort((a, b) => minutesBetween(b.startsAt, a.startsAt) || a.name.localeCompare(b.name, "en"));
}

export function bestMeal(
  snapshot: Snapshot,
  config: PlannerConfig,
  commitment: Commitment | null,
): Suggestion | null {
  const { allowance, mealMarginMinutes } = config;
  const meal = mealSchema.options.find((option) => {
    const { from, until } = mealTimes(snapshot, config, option);
    return isWithin(snapshot.now, from, until);
  });
  if (!meal || snapshot.skippedActivityIds.includes(meal)) return null;

  const { from, until } = mealTimes(snapshot, config, meal);
  const mealsAt = [
    ...snapshot.ateAt,
    ...snapshot.commitments.filter(({ kind }) => kind.endsWith("meal")).map((c) => c.startsAt),
  ];
  const isSorted = mealsAt.some((at) =>
    isWithin(at, addMinutes(from, -mealMarginMinutes), addMinutes(until, mealMarginMinutes)),
  );
  if (isSorted || !fitsBefore(snapshot.now, allowance.mealMinutes, commitment, config)) return null;

  const [restaurant] = rankRestaurants(snapshot, config, commitment);
  return restaurant
    ? {
        decision: { kind: "meal", meal, restaurant },
        score: config.mealScore,
        isDue: true,
        isShowing: false,
      }
    : null;
}
