import { defaultConfig, type PlannerConfig, RULE_VERSION } from "./config.ts";
import {
  childrenWithoutHeight,
  type Evaluation,
  evaluateActivity,
  type Issue,
} from "./evaluate.ts";
import type {
  Activity,
  Commitment,
  Meal,
  PartyMember,
  Performance,
  Preferences,
  Restaurant,
  Snapshot,
} from "./model.ts";
import {
  bestMeal,
  bestPerformance,
  mealAround,
  performancesAhead,
  rankRestaurants,
} from "./suggestions.ts";
import { addMinutes, type Instant, minutesBetween, toMs } from "./time.ts";
import { placeOfArea, walkMinutes } from "./travel.ts";

/** Going straight to the next booking from here. */
export type DirectRoute = {
  commitment: Commitment;
  /** Null when we have no walking time. */
  walkMinutes: number | null;
  arriveAt: Instant | null;
  /** When to set off to arrive with the buffer intact. */
  leaveBy: Instant | null;
  /** Spare minutes beyond the arrival buffer if the party leaves now. */
  spareMinutes: number | null;
};

export type Decision =
  | { kind: "activity"; ranked: [Evaluation, ...Evaluation[]] }
  | { kind: "performance"; performance: Performance; startsInMinutes: number }
  /** The meal is null when they chose to eat outside the usual times. */
  | { kind: "meal"; meal: Meal | null; restaurant: Restaurant }
  /** Null when no next opening is published, or no ride suits everyone. */
  | { kind: "parks-closed"; opensAt: Instant | null; firstRide: Activity | null }
  | { kind: "head-to-booking"; route: DirectRoute }
  | { kind: "under-way"; commitment: Commitment; startedMinutesAgo: number }
  | { kind: "need-height"; members: PartyMember[]; options: Evaluation[] }
  | { kind: "waits-unknown"; options: Evaluation[] }
  | { kind: "take-a-break"; until: Instant };

/** An idea of ours, something already in their day, or something they are in the middle of. */
export type Stage = "suggestion" | "next-stop" | "under-way";

export type Recommendation = {
  ruleVersion: string;
  evaluatedAt: Instant;
  decision: Decision;
  stage: Stage;
  /** Always present when there is a booking, whatever the decision. */
  nextBooking: DirectRoute | null;
  /** Every activity, with every reason it was accepted or ruled out. */
  evaluations: Evaluation[];
  /** Everywhere they could eat now, best first. */
  restaurants: Restaurant[];
  /** Every performance they could still catch today, soonest first. */
  performances: Performance[];
  freshness: {
    waits: "fresh" | "stale" | "unavailable";
    waitsAgeMinutes: number | null;
    weather: "fresh" | "stale" | "unavailable";
  };
};

export type Appetite = "hungry" | "not-hungry";

export type RecommendOptions = {
  config?: PlannerConfig;
  /** The family asked to rest rather than ride. */
  wantsBreak?: boolean;
  /** What they are reading now. It stays unless it stops being possible or something is due. */
  showingId?: string | null;
  /** The ride, restaurant or commitment they said yes to. It stays until something is due. */
  chosenId?: string | null;
  /** At mealtimes, whether they asked to eat or to do something else. Null when they haven't said. */
  appetite?: Appetite | null;
};

/** The one decision-maker. Pure: same input, same answer. No clock, network or storage. */
export function recommend(
  snapshot: Snapshot,
  preferences: Preferences,
  {
    config = defaultConfig,
    wantsBreak = false,
    showingId = null,
    chosenId = null,
    appetite = null,
  }: RecommendOptions = {},
): Recommendation {
  const commitment = findNextCommitment(snapshot, config);
  const nextBooking = commitment && directRoute(snapshot, commitment);
  const evaluations = snapshot.activities.map((activity) =>
    evaluateActivity(snapshot, preferences, config, activity, commitment),
  );
  const decision =
    snapshot.currentAreaId === null
      ? decideAnywhere(snapshot, config, evaluations, nextBooking, {
          showingId,
          chosenId,
          appetite,
        })
      : decide(snapshot, config, evaluations, nextBooking, wantsBreak);
  return {
    ruleVersion: RULE_VERSION,
    evaluatedAt: snapshot.now,
    decision,
    stage: stageOf(decision, chosenId),
    nextBooking,
    evaluations,
    restaurants: rankRestaurants(snapshot, config, commitment),
    performances: performancesAhead(snapshot, config),
    freshness: freshness(snapshot, config),
  };
}

function stageOf(decision: Decision, chosenId: string | null): Stage {
  switch (decision.kind) {
    case "under-way":
      return "under-way";
    case "head-to-booking":
      return "next-stop";
    case "activity":
      return decision.ranked[0].activity.id === chosenId ? "next-stop" : "suggestion";
    case "meal":
      return decision.restaurant.id === chosenId ? "next-stop" : "suggestion";
    default:
      return "suggestion";
  }
}

function decide(
  snapshot: Snapshot,
  config: PlannerConfig,
  evaluations: Evaluation[],
  nextBooking: DirectRoute | null,
  wantsBreak: boolean,
): Decision {
  const spare = nextBooking?.spareMinutes ?? null;
  // No time left at all: nothing else matters.
  if (nextBooking && spare !== null && spare <= 0)
    return { kind: "head-to-booking", route: nextBooking };

  if (!wantsBreak) {
    const [best, ...rest] = evaluations.filter((e) => e.feasible).sort(compareEvaluations);
    if (best) return { kind: "activity", ranked: [best, ...rest] };

    const missing = missingFact(snapshot, evaluations);
    if (missing) return missing;
  }

  const headWithin = wantsBreak ? 0 : config.headToCommitmentWithinMinutes;
  if (nextBooking && (spare === null || spare <= headWithin))
    return { kind: "head-to-booking", route: nextBooking };
  const breakMinutes = Math.min(config.breakMinutes, spare ?? config.breakMinutes);
  return { kind: "take-a-break", until: addMinutes(snapshot.now, breakMinutes) };
}

const blockedOnlyBy = (evaluations: Evaluation[], ...codes: Issue["code"][]) =>
  evaluations.filter((e) => e.issues.every(({ code }) => codes.includes(code)));

function missingFact(snapshot: Snapshot, evaluations: Evaluation[]): Decision | null {
  const needHeight = blockedOnlyBy(evaluations, "height-unknown");
  if (needHeight.length > 0)
    return {
      kind: "need-height",
      members: childrenWithoutHeight(snapshot.party),
      options: needHeight,
    };
  const needWait = blockedOnlyBy(evaluations, "status-unknown", "wait-unknown");
  const usual = (e: Evaluation) => e.activity.usualWaitMinutes ?? Number.MAX_SAFE_INTEGER;
  return needWait.length > 0
    ? { kind: "waits-unknown", options: needWait.sort((a, b) => byWalk(a, b, usual(a) - usual(b))) }
    : null;
}

/** Without a location there are no walking times, so this compares everything on offer instead. */
function decideAnywhere(
  snapshot: Snapshot,
  config: PlannerConfig,
  evaluations: Evaluation[],
  nextBooking: DirectRoute | null,
  {
    showingId,
    chosenId,
    appetite,
  }: Required<Pick<RecommendOptions, "showingId" | "chosenId" | "appetite">>,
): Decision {
  const closed = parksClosed(snapshot, config, evaluations);
  if (closed) return closed;

  const commitment = nextBooking?.commitment ?? null;
  const freeMinutes = commitment
    ? minutesBetween(snapshot.now, commitment.startsAt) -
      commitment.arrivalBufferMinutes -
      config.allowance.walkMinutes
    : Number.POSITIVE_INFINITY;
  if (nextBooking && freeMinutes <= 0) return { kind: "head-to-booking", route: nextBooking };
  const committed =
    findUnderWay(snapshot) ?? findChosen(snapshot, config, evaluations, chosenId ?? "");
  if (committed) return committed;

  const isShowing = (e: Evaluation) => e.activity.id === showingId;
  const [ride, ...otherRides] = evaluations
    .filter((e) => e.feasible)
    .sort((a, b) => Number(isShowing(b)) - Number(isShowing(a)) || compareEvaluations(a, b));
  const performance = bestPerformance(snapshot, config, commitment, showingId);
  const meal = appetite === "not-hungry" ? null : bestMeal(snapshot, config, commitment);
  if (meal && appetite === "hungry") return meal.decision;

  const due = [performance?.isDue ? performance : null, meal]
    .flatMap((option) => option ?? [])
    .sort((a, b) => b.score - a.score)[0];
  if (due) return due.decision;
  if (
    performance &&
    (!ride || beats(performance, { score: ride.score, isShowing: isShowing(ride) }))
  )
    return performance.decision;
  if (ride) return { kind: "activity", ranked: [ride, ...otherRides] };

  const [shortest, ...longer] = blockedOnlyBy(evaluations, "queue-over-limit").sort(
    (a, b) => (a.waitMinutes ?? 0) - (b.waitMinutes ?? 0) || compareEvaluations(a, b),
  );
  if (shortest) return { kind: "activity", ranked: [shortest, ...longer] };
  const missing = missingFact(snapshot, evaluations);
  if (missing) return missing;
  if (nextBooking && freeMinutes <= config.headToCommitmentWithinMinutes)
    return { kind: "head-to-booking", route: nextBooking };
  return {
    kind: "take-a-break",
    until: addMinutes(snapshot.now, Math.min(config.breakMinutes, freeMinutes)),
  };
}

function findUnderWay(snapshot: Snapshot): Decision | null {
  const started = snapshot.commitments
    .filter(({ id }) => !snapshot.completedCommitmentIds.includes(id))
    .map((commitment) => ({
      commitment,
      startedMinutesAgo: minutesBetween(commitment.startsAt, snapshot.now),
    }))
    .filter(
      ({ commitment, startedMinutesAgo }) =>
        startedMinutesAgo >= 0 && startedMinutesAgo < commitment.durationMinutes,
    )
    .sort((a, b) => a.startedMinutesAgo - b.startedMinutesAgo)[0];
  return started ? { kind: "under-way", ...started } : null;
}

/** A chosen ride stays even when it stops running, so they are told rather than moved along. */
function findChosen(
  snapshot: Snapshot,
  config: PlannerConfig,
  evaluations: Evaluation[],
  chosenId: string,
): Decision | null {
  const ride = evaluations.find(({ activity }) => activity.id === chosenId);
  if (ride) return { kind: "activity", ranked: [ride] };
  const restaurant = snapshot.restaurants.find(({ id }) => id === chosenId);
  if (restaurant) return { kind: "meal", meal: mealAround(snapshot, config), restaurant };
  const commitment = snapshot.commitments.find(
    ({ id, startsAt }) => id === chosenId && minutesBetween(snapshot.now, startsAt) > 0,
  );
  return commitment ? { kind: "head-to-booking", route: directRoute(snapshot, commitment) } : null;
}

type Standing = { score: number; isShowing: boolean };
const beats = (a: Standing, b: Standing) =>
  a.isShowing === b.isShowing ? a.score > b.score : a.isShowing;

function parksClosed(
  snapshot: Snapshot,
  { weights }: PlannerConfig,
  evaluations: Evaluation[],
): Decision | null {
  const now = toMs(snapshot.now);
  const ours = snapshot.parks.filter(({ id }) => snapshot.ticketedParkIds.includes(id));
  const mayBeOpen = ours.some(
    ({ hours }) => !hours || (toMs(hours.opensAt) <= now && now < toMs(hours.closesAt)),
  );
  if (ours.length === 0 || mayBeOpen) return null;
  const openings = ours
    .flatMap(({ id, hours }) =>
      hours && toMs(hours.opensAt) > now ? [{ id, opensAt: hours.opensAt }] : [],
    )
    .sort((a, b) => toMs(a.opensAt) - toMs(b.opensAt));
  const opensAt = openings[0]?.opensAt ?? null;
  const parkOf = new Map(snapshot.areas.map(({ id, parkId }) => [id, parkId]));
  const isFirst = ({ activity }: Evaluation) =>
    openings.some((park) => park.id === parkOf.get(activity.areaId) && park.opensAt === opensAt);
  const [first] = blockedOnlyBy(evaluations, "status-unknown", "wait-unknown")
    .filter(isFirst)
    .map((e) => ({
      ...e,
      score: e.score + (e.activity.usualWaitMinutes ?? 0) * weights.usualWaitMinute,
    }))
    .sort(compareEvaluations);
  return { kind: "parks-closed", opensAt, firstRide: first?.activity ?? null };
}

/** Score, then the shorter walk, then ID so ties never flicker. */
export function compareEvaluations(a: Evaluation, b: Evaluation): number {
  return b.score - a.score || byWalk(a, b);
}

function byWalk(a: Evaluation, b: Evaluation, otherwise = 0): number {
  const walk = (e: Evaluation) => e.walkMinutes ?? Number.MAX_SAFE_INTEGER;
  return walk(a) - walk(b) || otherwise || (a.activity.id < b.activity.id ? -1 : 1);
}

function findNextCommitment(snapshot: Snapshot, config: PlannerConfig): Commitment | null {
  const hasNoLocation = snapshot.currentAreaId === null;
  const isAhead = ({ startsAt }: Commitment) => {
    const startsInMinutes = minutesBetween(snapshot.now, startsAt);
    return hasNoLocation ? startsInMinutes > 0 : startsInMinutes >= -config.lateGraceMinutes;
  };
  return (
    snapshot.commitments
      .filter((c) => !snapshot.completedCommitmentIds.includes(c.id) && isAhead(c))
      .sort((a, b) => minutesBetween(b.startsAt, a.startsAt))[0] ?? null
  );
}

function directRoute(snapshot: Snapshot, commitment: Commitment): DirectRoute {
  const walk = walkMinutes(snapshot.travel, placeOfArea(snapshot.currentAreaId), {
    id: commitment.placeId,
    areaId: commitment.areaId,
  });
  if (walk === null)
    return { commitment, walkMinutes: null, arriveAt: null, leaveBy: null, spareMinutes: null };
  const arriveAt = addMinutes(snapshot.now, walk);
  return {
    commitment,
    walkMinutes: walk,
    arriveAt,
    leaveBy: addMinutes(commitment.startsAt, -(commitment.arrivalBufferMinutes + walk)),
    spareMinutes: minutesBetween(arriveAt, commitment.startsAt) - commitment.arrivalBufferMinutes,
  };
}

function freshness(snapshot: Snapshot, config: PlannerConfig): Recommendation["freshness"] {
  const waitsAge =
    snapshot.waitsObservedAt && minutesBetween(snapshot.waitsObservedAt, snapshot.now);
  const weather = snapshot.weather;
  return {
    waitsAgeMinutes: waitsAge === null ? null : Number(waitsAge),
    waits:
      waitsAge === null
        ? "unavailable"
        : Number(waitsAge) > config.waitsStaleAfterMinutes
          ? "stale"
          : "fresh",
    weather:
      weather.status === "unknown"
        ? "unavailable"
        : minutesBetween(weather.observedAt, snapshot.now) > config.weatherStaleAfterMinutes
          ? "stale"
          : "fresh",
  };
}
