import type { Evaluation } from "./evaluate.ts";
import type { Snapshot } from "./model.ts";
import type { Recommendation } from "./recommend.ts";
import { formatParisTime } from "./time.ts";

export type Explanation = {
  headline: string;
  body: string;
};

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

/**
 * Plain-English answer built only from calculated facts. This is what the family sees when
 * there is no AI, and the fallback when a model times out or returns something invalid.
 * `choice` selects a ranked option, for "Show another".
 */
export function explain(result: Recommendation, snapshot: Snapshot, choice = 0): Explanation {
  const { decision } = result;
  switch (decision.kind) {
    case "activity": {
      const best = decision.ranked[choice] ?? decision.ranked[0];
      return {
        headline: `Try ${best.activity.name}`,
        body: describeActivity(result, snapshot, best, decision.ranked[choice + 1]),
      };
    }
    case "head-to-booking": {
      const { commitment, walkMinutes, arriveAt, spareMinutes } = decision.route;
      const starts = formatParisTime(commitment.startsAt);
      if (walkMinutes === null || arriveAt === null || spareMinutes === null)
        return {
          headline: `Head to ${commitment.title}`,
          body: `It starts at ${starts}. We don't have a walking time from here, so allow extra.`,
        };
      const arrival = `It's a ${walkMinutes}-minute walk, so you'd arrive around ${formatParisTime(arriveAt)} for ${starts}.`;
      const early = spareMinutes + commitment.arrivalBufferMinutes;
      const consequence =
        early < 0
          ? ` That's about ${-early} minutes late, so consider letting them know.`
          : spareMinutes < 0
            ? " You'll be there in time, but with less margin than you wanted."
            : " Nothing else fits comfortably before then.";
      return { headline: `Head to ${commitment.title} now`, body: arrival + consequence };
    }
    case "need-height":
      return {
        headline: "We need a height first",
        body: `Add the height for ${list.format(decision.members.map((m) => m.label))} to check ${list.format(names(decision.options))}.`,
      };
    case "waits-unknown":
      return {
        headline: "Wait times are unknown right now",
        body: `We can't promise finish times. ${list.format(names(decision.options.slice(0, 3)))} could suit you: check the board at the entrance before joining.`,
      };
    case "take-a-break":
      return {
        headline: "Take a break",
        body: `Rest until around ${formatParisTime(decision.until)}, then check again.`,
      };
  }
}

const names = (evaluations: Evaluation[]) => evaluations.map((e) => e.activity.name);

function describeActivity(
  result: Recommendation,
  snapshot: Snapshot,
  chosen: Evaluation,
  alternative: Evaluation | undefined,
): string {
  const { timing, activity } = chosen;
  if (!timing) return describeQueue(result, chosen, alternative);
  const stale = result.freshness.waits === "stale";
  const wait = stale
    ? `the wait was ${timing.waitMinutes} minutes when last seen, ${result.freshness.waitsAgeMinutes} minutes ago`
    : `the posted wait is ${timing.waitMinutes} minutes`;
  const sentences = [`It's a ${timing.walkMinutes}-minute walk and ${wait}.`];

  const finish = formatParisTime(timing.finishAt);
  const booking = result.nextBooking?.commitment;
  const verb = stale ? "If that still holds, you'd" : "You should";
  sentences.push(
    timing.booking && booking
      ? `${verb} finish around ${finish} and reach ${booking.title} around ${formatParisTime(timing.booking.arriveAt)}, ${timing.booking.minutesEarly} minutes before your booking.`
      : `${verb} finish around ${finish}.`,
  );

  const rainDue = snapshot.weather.status === "known" && snapshot.weather.rain !== null;
  if (rainDue)
    sentences.push(
      {
        indoor: "It's indoors if the rain starts.",
        outdoor: "It's outdoors, so watch for rain.",
        unknown: "Rain is due, and we don't know if it's indoors.",
      }[activity.exposure],
    );
  if (alternative?.timing) sentences.push(describeAlternative(chosen, alternative, rainDue));
  return sentences.join(" ");
}

function describeQueue(
  { freshness }: Recommendation,
  { activity: { usualWaitMinutes }, waitMinutes }: Evaluation,
  alternative: Evaluation | undefined,
): string {
  if (waitMinutes === null) return "";
  const usual =
    usualWaitMinutes === null
      ? ""
      : `, compared with about ${countMinutes(usualWaitMinutes)} usually`;
  const sentences = [
    freshness.waits === "stale"
      ? `The wait was ${countMinutes(waitMinutes)} when last seen, ${countMinutes(freshness.waitsAgeMinutes ?? 0)} ago${usual}.`
      : waitMinutes === 0
        ? `There is no queue${usual}.`
        : `The posted wait is ${countMinutes(waitMinutes)}${usual}.`,
  ];
  if (alternative && alternative.waitMinutes !== null)
    sentences.push(
      `Next best is ${alternative.activity.name}, at ${countMinutes(alternative.waitMinutes)}.`,
    );
  return sentences.join(" ");
}

const countMinutes = (minutes: number) => `${minutes} minute${minutes === 1 ? "" : "s"}`;

function describeAlternative(chosen: Evaluation, other: Evaluation, rainDue: boolean): string {
  const total = (e: Evaluation) =>
    e.timing
      ? e.timing.walkMinutes + e.timing.waitMinutes + e.timing.durationMinutes
      : Number.POSITIVE_INFINITY;
  const shorter = total(other) < total(chosen) ? "shorter " : "";
  const caveat = rainDue && other.activity.exposure === "outdoor" ? " if the weather holds" : "";
  const article = shorter ? "a" : "an";
  const exposure = other.activity.exposure === "unknown" ? "" : `${other.activity.exposure} `;
  return `${other.activity.name} is ${article} ${shorter}${exposure}alternative${caveat}.`;
}
