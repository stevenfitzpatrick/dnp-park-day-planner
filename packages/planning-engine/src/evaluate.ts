import type { PlannerConfig } from "./config.ts";
import type { Activity, Commitment, PartyMember, Preferences, Snapshot } from "./model.ts";
import { addMinutes, type Instant, minutesBetween, toMs } from "./time.ts";
import { walkMinutes } from "./travel.ts";

/** Facts that rule an activity out. */
export type RejectionCode =
  | "closed"
  | "down"
  | "excluded"
  | "skipped"
  | "avoids-thrills"
  | "avoids-outdoors"
  | "no-ticket"
  | "too-short"
  | "queue-over-limit"
  | "outside-park-hours"
  | "misses-booking";

/** Facts we would need before we could recommend an activity. */
export type UnknownCode =
  | "status-unknown"
  | "wait-unknown"
  | "height-unknown"
  | "restriction-unknown"
  | "route-unknown"
  | "hours-unknown";

export type Issue =
  | { type: "rejection"; code: RejectionCode; detail: string }
  | { type: "unknown"; code: UnknownCode; detail: string };

export type ScoreFactor = "favourite" | "disliked" | "wait" | "walk" | "rain" | "repeat";

export type Timing = {
  walkMinutes: number;
  /** Time spent at the gate if the party arrives before opening. */
  gateMinutes: number;
  waitMinutes: number;
  durationMinutes: number;
  finishAt: Instant;
  /** Null when there is no upcoming booking. */
  booking: {
    walkMinutes: number;
    arriveAt: Instant;
    /** Minutes before the booking itself starts. */
    minutesEarly: number;
    /** Spare minutes beyond the arrival buffer. Negative means the buffer is missed. */
    spareMinutes: number;
  } | null;
};

export type Evaluation = {
  activity: Activity;
  feasible: boolean;
  issues: Issue[];
  /** Null whenever any part of the sum is unknown: no precise promise without the facts. */
  timing: Timing | null;
  /** Known even when the wait is not. */
  walkMinutes: number | null;
  score: number;
  scoreParts: { factor: ScoreFactor; points: number }[];
};

export function evaluateActivity(
  snapshot: Snapshot,
  preferences: Preferences,
  config: PlannerConfig,
  activity: Activity,
  nextCommitment: Commitment | null,
): Evaluation {
  const issues: Issue[] = [];
  const reject = (code: RejectionCode, detail: string) =>
    issues.push({ type: "rejection", code, detail });
  const unknown = (code: UnknownCode, detail: string) =>
    issues.push({ type: "unknown", code, detail });

  const condition = snapshot.conditions[activity.id];
  if (condition?.status === "closed") reject("closed", "Closed today");
  else if (condition?.status === "down") reject("down", "Temporarily not running");
  else if (condition?.status !== "open") unknown("status-unknown", "No operating status");

  if (preferences.excludedIds.includes(activity.id)) reject("excluded", "On your never list");
  if (snapshot.skippedActivityIds.includes(activity.id)) reject("skipped", "Skipped today");
  if (preferences.avoidThrills && activity.intensity === "thrill")
    reject("avoids-thrills", "Thrill rides are off");
  if (preferences.avoidOutdoors && activity.exposure === "outdoor")
    reject("avoids-outdoors", "Outdoor rides are off");

  checkHeights(snapshot, activity, reject, unknown);

  const wait = snapshot.waitsObservedAt === null ? null : (condition?.waitMinutes ?? null);
  if (condition?.status === "open") {
    if (wait === null) unknown("wait-unknown", "Wait time not known");
    else if (wait > preferences.maxWaitMinutes)
      reject(
        "queue-over-limit",
        `${wait} min wait is over your ${preferences.maxWaitMinutes} min limit`,
      );
  }

  const here = { id: snapshot.currentAreaId, areaId: snapshot.currentAreaId };
  const walk = walkMinutes(snapshot.travel, here, activity);
  if (walk === null) unknown("route-unknown", "No walking time to this ride");

  const area = snapshot.areas.find((a) => a.id === activity.areaId);
  const park = snapshot.parks.find((p) => p.id === area?.parkId);
  if (!park || !snapshot.ticketedParkIds.includes(park.id))
    reject("no-ticket", "Not in a park you have tickets for today");
  if (park && !park.hours) unknown("hours-unknown", "Park hours not published");

  let onward: number | null = null;
  if (nextCommitment) {
    onward = walkMinutes(snapshot.travel, activity, {
      id: nextCommitment.placeId,
      areaId: nextCommitment.areaId,
    });
    if (onward === null) unknown("route-unknown", `No walking time on to ${nextCommitment.title}`);
  }

  let timing: Timing | null = null;
  if (walk !== null && park?.hours && (!nextCommitment || onward !== null)) {
    // With an unknown wait this is the best possible case, used only to reject what cannot fit.
    const candidate = calculateTiming(
      snapshot.now,
      { walk, wait: wait ?? 0, duration: activity.durationMinutes, onward: onward ?? 0 },
      park.hours.opensAt,
      nextCommitment,
    );
    if (toMs(candidate.finishAt) > toMs(park.hours.closesAt))
      reject("outside-park-hours", "Would finish after the park closes");
    if (candidate.booking && candidate.booking.spareMinutes < 0)
      reject(
        "misses-booking",
        `Reaches ${nextCommitment?.title} ${-candidate.booking.spareMinutes} min after your target arrival`,
      );
    if (wait !== null) timing = candidate;
  }

  const scoreParts = scoreActivity(snapshot, preferences, config, activity, walk, timing);
  return {
    activity,
    feasible: issues.length === 0,
    issues,
    timing,
    walkMinutes: walk,
    score: scoreParts.reduce((sum, part) => sum + part.points, 0),
    scoreParts,
  };
}

export const childrenWithoutHeight = (party: PartyMember[]): PartyMember[] =>
  party.filter((m) => m.kind === "child" && m.heightCm === null);

function checkHeights(
  snapshot: Snapshot,
  activity: Activity,
  reject: (code: RejectionCode, detail: string) => void,
  unknown: (code: UnknownCode, detail: string) => void,
) {
  const minimum = activity.minHeightCm;
  if (minimum === null) return;
  if (minimum === "unknown") {
    unknown("restriction-unknown", "Height rule not confirmed");
    return;
  }
  // The party stays together, so one person who cannot ride rules it out for everyone.
  const tooShort = snapshot.party.filter(
    (m) => m.kind === "child" && m.heightCm !== null && m.heightCm < minimum,
  );
  const notTold = childrenWithoutHeight(snapshot.party);
  if (tooShort.length > 0)
    reject("too-short", `${tooShort.map((m) => m.label).join(", ")} under ${minimum} cm`);
  else if (notTold.length > 0)
    unknown(
      "height-unknown",
      `Need height for ${notTold.map((m) => m.label).join(", ")} (${minimum} cm minimum)`,
    );
}

function calculateTiming(
  now: Instant,
  parts: { walk: number; wait: number; duration: number; onward: number },
  opensAt: Instant,
  commitment: Commitment | null,
): Timing {
  const gateMinutes = Math.max(0, minutesBetween(addMinutes(now, parts.walk), opensAt));
  const finishAt = addMinutes(now, parts.walk + gateMinutes + parts.wait + parts.duration);
  let booking: Timing["booking"] = null;
  if (commitment) {
    const arriveAt = addMinutes(finishAt, parts.onward);
    const minutesEarly = minutesBetween(arriveAt, commitment.startsAt);
    booking = {
      walkMinutes: parts.onward,
      arriveAt,
      minutesEarly,
      spareMinutes: minutesEarly - commitment.arrivalBufferMinutes,
    };
  }
  return {
    walkMinutes: parts.walk,
    gateMinutes,
    waitMinutes: parts.wait,
    durationMinutes: parts.duration,
    finishAt,
    booking,
  };
}

function scoreActivity(
  snapshot: Snapshot,
  preferences: Preferences,
  { weights, rainMarginMinutes }: PlannerConfig,
  activity: Activity,
  walk: number | null,
  timing: Timing | null,
): Evaluation["scoreParts"] {
  const parts: Evaluation["scoreParts"] = [];
  const add = (factor: ScoreFactor, points: number) => {
    if (points !== 0) parts.push({ factor, points });
  };
  if (preferences.favouriteIds.includes(activity.id)) add("favourite", weights.favourite);
  if (preferences.dislikedIds.includes(activity.id)) add("disliked", weights.disliked);
  if (snapshot.completedActivityIds.includes(activity.id)) add("repeat", weights.repeat);
  if (walk !== null)
    add("walk", walk * weights.walkMinute * (preferences.tired ? weights.tiredWalkMultiplier : 1));
  if (timing) {
    add("wait", (timing.waitMinutes + timing.gateMinutes) * weights.waitMinute);
    if (activity.exposure === "outdoor" && rainOverlaps(snapshot, timing, rainMarginMinutes))
      add("rain", weights.rainExposure);
  }
  return parts;
}

function rainOverlaps(snapshot: Snapshot, timing: Timing, marginMinutes: number): boolean {
  if (snapshot.weather.status !== "known" || !snapshot.weather.rain) return false;
  const { from, until } = snapshot.weather.rain;
  const outsideFrom = addMinutes(snapshot.now, timing.walkMinutes);
  return (
    toMs(from) <= toMs(addMinutes(timing.finishAt, marginMinutes)) &&
    toMs(until) >= toMs(outsideFrom)
  );
}
