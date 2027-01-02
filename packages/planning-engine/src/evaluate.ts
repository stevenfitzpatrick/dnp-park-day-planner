import type { PlannerConfig } from "./config.ts";
import type { Activity, Commitment, PartyMember, Preferences, Snapshot } from "./model.ts";
import { addMinutes, type Instant, minutesBetween, toMs } from "./time.ts";
import { placeOfArea, walkMinutes } from "./travel.ts";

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
  | "duration-unknown"
  | "hours-unknown";

export type Issue =
  | { type: "rejection"; code: RejectionCode; detail: string }
  | { type: "unknown"; code: UnknownCode; detail: string };

export type ScoreFactor =
  | "favourite"
  | "wished"
  | "disliked"
  | "wait"
  | "usual-wait"
  | "walk"
  | "rain"
  | "repeat"
  | "nearby";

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
  /** Known even when the walk or the ride's length is not. */
  waitMinutes: number | null;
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

  const here = placeOfArea(snapshot.currentAreaId);
  const walk = walkMinutes(snapshot.travel, here, activity);
  const duration = activity.durationMinutes;
  // Someone who has not said where they are is choosing a ride, not timing a day.
  if (here !== null) {
    if (walk === null) unknown("route-unknown", "No walking time to this ride");
    if (duration === null) unknown("duration-unknown", "Ride length not known");
  }

  const area = snapshot.areas.find((a) => a.id === activity.areaId);
  const park = snapshot.parks.find((p) => p.id === area?.parkId);
  if (!park || !snapshot.ticketedParkIds.includes(park.id))
    reject("no-ticket", "Not in a park you have tickets for today");
  if (park && !park.hours) unknown("hours-unknown", "Park hours not published");

  const { allowance } = config;
  const leavesTimeFor = (now: Instant, minutes: number) =>
    fitsBefore(now, minutes, nextCommitment, config);

  let onward: number | null = null;
  if (nextCommitment) {
    onward = walkMinutes(snapshot.travel, activity, {
      id: nextCommitment.placeId,
      areaId: nextCommitment.areaId,
    });
    if (onward === null && here !== null)
      unknown("route-unknown", `No walking time on to ${nextCommitment.title}`);
    if (here === null && !leavesTimeFor(snapshot.now, (wait ?? 0) + allowance.rideMinutes))
      reject("misses-booking", `Too close to ${nextCommitment.title}`);
  }

  let timing: Timing | null = null;
  const isOnwardSettled = !nextCommitment || onward !== null || here === null;
  if ((walk !== null || here === null) && park?.hours && isOnwardSettled) {
    // With anything unknown this is the best possible case, used only to reject what cannot fit.
    const candidate = calculateTiming(
      snapshot.now,
      { walk: walk ?? 0, wait: wait ?? 0, duration: duration ?? 0, onward: onward ?? 0 },
      park.hours.opensAt,
      onward === null ? null : nextCommitment,
    );
    if (toMs(candidate.finishAt) > toMs(park.hours.closesAt))
      reject("outside-park-hours", "Would finish after the park closes");
    if (candidate.booking && candidate.booking.spareMinutes < 0)
      reject(
        "misses-booking",
        `Reaches ${nextCommitment?.title} ${-candidate.booking.spareMinutes} min after your target arrival`,
      );
    if (walk !== null && wait !== null && duration !== null) timing = candidate;
  }

  const scoreParts = scoreActivity(snapshot, preferences, config, activity, { walk, wait }, timing);
  return {
    activity,
    feasible: issues.length === 0,
    issues,
    timing,
    waitMinutes: wait,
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
  { walk, wait }: { walk: number | null; wait: number | null },
  timing: Timing | null,
): Evaluation["scoreParts"] {
  const parts: Evaluation["scoreParts"] = [];
  const add = (factor: ScoreFactor, points: number) => {
    if (points !== 0) parts.push({ factor, points });
  };
  const wished = wishPoints(preferences, weights, activity, wait);
  const favourite = preferences.favouriteIds.includes(activity.id) ? weights.favourite : 0;
  if (wished > favourite) add("wished", wished);
  else add("favourite", favourite);
  if (preferences.dislikedIds.includes(activity.id)) add("disliked", weights.disliked);
  if (snapshot.completedActivityIds.includes(activity.id)) add("repeat", weights.repeat);
  if (walk !== null)
    add("walk", walk * weights.walkMinute * (preferences.tired ? weights.tiredWalkMultiplier : 1));
  if (wait !== null) {
    add("wait", (wait + (timing?.gateMinutes ?? 0)) * weights.waitMinute);
    add("usual-wait", (activity.usualWaitMinutes ?? 0) * weights.usualWaitMinute);
  }
  const outside =
    timing === null
      ? { from: snapshot.now, until: addMinutes(snapshot.now, wait ?? 0) }
      : { from: addMinutes(snapshot.now, timing.walkMinutes), until: timing.finishAt };
  const isTimed = timing !== null || snapshot.currentAreaId === null;
  if (
    isTimed &&
    activity.exposure === "outdoor" &&
    rainOverlaps(snapshot, outside, rainMarginMinutes)
  )
    add("rain", weights.rainExposure);
  add("nearby", nearbyPoints(snapshot, weights, activity.areaId));
  return parts;
}

function wishPoints(
  { wishedIds, wishedTodayIds }: Preferences,
  weights: PlannerConfig["weights"],
  { id, usualWaitMinutes }: Activity,
  wait: number | null,
): number {
  const points = wishedTodayIds.includes(id)
    ? weights.wishedToday
    : wishedIds.includes(id)
      ? weights.wished
      : 0;
  if (wait === null || usualWaitMinutes === null) return points;
  const overUsual = Math.max(0, wait - usualWaitMinutes);
  return Math.max(0, points + overUsual * weights.wishedMinuteOverUsual);
}

/** Whether something this long, with a walk each way, still ends before the next booking. */
export function fitsBefore(
  now: Instant,
  minutes: number,
  commitment: Commitment | null,
  { allowance }: PlannerConfig,
): boolean {
  if (!commitment) return true;
  const free = minutesBetween(now, commitment.startsAt) - commitment.arrivalBufferMinutes;
  return minutes + 2 * allowance.walkMinutes <= free;
}

export function nearbyPoints(
  { areas, lastAreaId }: Snapshot,
  weights: PlannerConfig["weights"],
  areaId: string | null,
): number {
  if (lastAreaId === null || areaId === null) return 0;
  if (areaId === lastAreaId) return weights.sameArea;
  const parkOf = (id: string) => areas.find((area) => area.id === id)?.parkId;
  return parkOf(areaId) === parkOf(lastAreaId) ? 0 : weights.otherPark;
}

function rainOverlaps(
  snapshot: Snapshot,
  outside: { from: Instant; until: Instant },
  marginMinutes: number,
): boolean {
  if (snapshot.weather.status !== "known" || !snapshot.weather.rain) return false;
  const { from, until } = snapshot.weather.rain;
  return (
    toMs(from) <= toMs(addMinutes(outside.until, marginMinutes)) &&
    toMs(until) >= toMs(outside.from)
  );
}
