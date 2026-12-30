import { defaultConfig, type PlannerConfig, RULE_VERSION } from "./config.ts";
import { childrenWithoutHeight, type Evaluation, evaluateActivity } from "./evaluate.ts";
import type { Commitment, PartyMember, Preferences, Snapshot } from "./model.ts";
import { addMinutes, type Instant, minutesBetween } from "./time.ts";
import { walkMinutes } from "./travel.ts";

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
  | { kind: "head-to-booking"; route: DirectRoute }
  | { kind: "need-height"; members: PartyMember[]; options: Evaluation[] }
  | { kind: "waits-unknown"; options: Evaluation[] }
  | { kind: "take-a-break"; until: Instant };

export type Recommendation = {
  ruleVersion: string;
  evaluatedAt: Instant;
  decision: Decision;
  /** Always present when there is a booking, whatever the decision. */
  nextBooking: DirectRoute | null;
  /** Every activity, with every reason it was accepted or ruled out. */
  evaluations: Evaluation[];
  freshness: {
    waits: "fresh" | "stale" | "unavailable";
    waitsAgeMinutes: number | null;
    weather: "fresh" | "stale" | "unavailable";
  };
};

export type RecommendOptions = {
  config?: PlannerConfig;
  /** The family asked to rest rather than ride. */
  wantsBreak?: boolean;
};

/** The one decision-maker. Pure: same input, same answer. No clock, network or storage. */
export function recommend(
  snapshot: Snapshot,
  preferences: Preferences,
  { config = defaultConfig, wantsBreak = false }: RecommendOptions = {},
): Recommendation {
  const commitment = findNextCommitment(snapshot, config);
  const nextBooking = commitment && directRoute(snapshot, commitment);
  const evaluations = snapshot.activities.map((activity) =>
    evaluateActivity(snapshot, preferences, config, activity, commitment),
  );
  return {
    ruleVersion: RULE_VERSION,
    evaluatedAt: snapshot.now,
    decision: decide(snapshot, config, evaluations, nextBooking, wantsBreak),
    nextBooking,
    evaluations,
    freshness: freshness(snapshot, config),
  };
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

    const blockedOnlyBy = (code: string) =>
      evaluations.filter((e) => e.issues.every((issue) => issue.code === code));
    const needHeight = blockedOnlyBy("height-unknown");
    if (needHeight.length > 0)
      return {
        kind: "need-height",
        members: childrenWithoutHeight(snapshot.party),
        options: needHeight,
      };
    const needWait = blockedOnlyBy("wait-unknown");
    if (needWait.length > 0) return { kind: "waits-unknown", options: needWait.sort(byWalk) };
  }

  const headWithin = wantsBreak ? 0 : config.headToCommitmentWithinMinutes;
  if (nextBooking && (spare === null || spare <= headWithin))
    return { kind: "head-to-booking", route: nextBooking };
  const breakMinutes = Math.min(config.breakMinutes, spare ?? config.breakMinutes);
  return { kind: "take-a-break", until: addMinutes(snapshot.now, breakMinutes) };
}

/** Score, then the shorter walk, then ID so ties never flicker. */
export function compareEvaluations(a: Evaluation, b: Evaluation): number {
  return b.score - a.score || byWalk(a, b);
}

function byWalk(a: Evaluation, b: Evaluation): number {
  const walk = (e: Evaluation) => e.walkMinutes ?? Number.MAX_SAFE_INTEGER;
  return walk(a) - walk(b) || (a.activity.id < b.activity.id ? -1 : 1);
}

function findNextCommitment(snapshot: Snapshot, config: PlannerConfig): Commitment | null {
  return (
    snapshot.commitments
      .filter(
        (c) =>
          !snapshot.completedCommitmentIds.includes(c.id) &&
          minutesBetween(snapshot.now, c.startsAt) >= -config.lateGraceMinutes,
      )
      .sort((a, b) => minutesBetween(b.startsAt, a.startsAt))[0] ?? null
  );
}

function directRoute(snapshot: Snapshot, commitment: Commitment): DirectRoute {
  const walk = walkMinutes(
    snapshot.travel,
    { id: snapshot.currentAreaId, areaId: snapshot.currentAreaId },
    { id: commitment.placeId, areaId: commitment.areaId },
  );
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
