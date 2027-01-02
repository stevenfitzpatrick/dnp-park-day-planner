import type { Evaluation, ScoreFactor } from "./evaluate.ts";
import type { Commitment, Snapshot } from "./model.ts";
import type { Recommendation } from "./recommend.ts";
import { formatParisTime, minutesBetween, parisDate, toMs } from "./time.ts";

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
      if (result.stage === "next-stop")
        return { headline: `Head to ${best.activity.name}`, body: describeChosen(result, best) };
      return {
        headline: `Try ${best.activity.name}`,
        body: describeActivity(result, snapshot, best, decision.ranked[choice + 1]),
      };
    }
    case "performance": {
      const { kind, name, startsAt, isLastToday } = decision.performance;
      const early = kind === "show" ? "" : " Go early for a good view.";
      return {
        headline: kind === "fireworks" ? `Find a spot for ${name}` : `See ${name}`,
        body: `It starts at ${formatParisTime(startsAt)}${kind === "show" && isLastToday ? ", the last time today" : ""}.${early}`,
      };
    }
    case "meal": {
      const { service, closesAt } = decision.restaurant;
      const kindOfMeal = {
        counter: "Quick service, so no booking needed.",
        buffet: "It's a buffet. Ask at the door, as tables can be booked up.",
        table: "Ask at the door, as tables can be booked up.",
      };
      return {
        headline: `${decision.meal ? capitalise(decision.meal) : "Eat"} at ${decision.restaurant.name}`,
        body: `${kindOfMeal[service]} Open until ${formatParisTime(closesAt)}.`,
      };
    }
    case "parks-closed": {
      const { firstRide, opensAt } = decision;
      if (!opensAt)
        return { headline: "The parks are closed", body: "The next opening time isn't known yet." };
      if (!firstRide)
        return {
          headline: "The parks are closed",
          body: `They next open at ${formatParisTime(opensAt)}.`,
        };
      const usual = firstRide.usualWaitMinutes;
      const day =
        parisDate(opensAt) === parisDate(snapshot.now)
          ? "when the gates open"
          : minutesBetween(snapshot.now, opensAt) < 24 * 60
            ? "first thing tomorrow"
            : "first thing when the parks reopen";
      return {
        headline: `Start with ${firstRide.name}`,
        body:
          usual === null
            ? `Go ${day}, before the queues build.`
            : `Its queue is usually about ${countMinutes(usual)}, so go ${day}.`,
      };
    }
    case "head-to-booking": {
      const { commitment, walkMinutes, arriveAt, spareMinutes } = decision.route;
      const starts = formatParisTime(commitment.startsAt);
      if (walkMinutes === null || arriveAt === null || spareMinutes === null)
        return {
          headline: `Head to ${commitment.title}`,
          body: `It starts at ${starts}. Allow time to get there.`,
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
    case "under-way": {
      const { kind, title, startsAt } = decision.commitment;
      const time = formatParisTime(startsAt);
      const started = {
        meal: `Your table was booked for ${time}.`,
        "character-meal": `Your table was booked for ${time}.`,
        "premier-access": `Your slot started at ${time}.`,
        show: `It started at ${time}.`,
        fireworks: `It started at ${time}.`,
        "character-meet": `It started at ${time}.`,
      };
      return { headline: `Enjoy ${title}`, body: started[kind] };
    }
    case "need-height":
      return {
        headline: "We need a height first",
        body: `Add the height for ${list.format(decision.members.map((m) => m.label))} to check ${list.format(names(decision.options))}.`,
      };
    case "waits-unknown": {
      const [first] = decision.options;
      if (snapshot.currentAreaId === null && first)
        return {
          headline: `Try ${first.activity.name}`,
          body: "We can't see the live queues right now, so check the sign at the entrance first.",
        };
      return {
        headline: "Wait times are unknown right now",
        body: `We can't promise finish times. ${list.format(names(decision.options.slice(0, 3)))} could suit you: check the board at the entrance before joining.`,
      };
    }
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
  if (!timing) return describePick(result, snapshot, chosen);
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

/** What to know about a ride they have already said yes to. */
function describeChosen(
  { nextBooking, freshness }: Recommendation,
  { activity, issues, waitMinutes }: Evaluation,
): string {
  if (issues.some(({ code }) => code === "closed" || code === "down"))
    return "It isn't running right now, so you may want another idea.";
  if (waitMinutes === null)
    return "We can't see its queue right now, so check the sign at the entrance first.";
  const usual = activity.usualWaitMinutes;
  const sentences = [
    ...(usual === null ? [] : [`The queue is usually about ${countMinutes(usual)}.`]),
    ...(nextBooking ? [`You're free until ${describeStart(nextBooking.commitment)}.`] : []),
    ...(freshness.waits === "stale" ? [describeAge(freshness.waitsAgeMinutes ?? 0)] : []),
  ];
  return sentences.join(" ") || "It's in your day.";
}

const describeAge = (minutes: number) => `The queue was last checked ${countMinutes(minutes)} ago.`;

/** One line on why this ride, for someone whose walking times we don't know. */
function describePick(
  { nextBooking, freshness }: Recommendation,
  { now, weather }: Snapshot,
  { activity, waitMinutes, issues, scoreParts }: Evaluation,
): string {
  if (issues.some(({ code }) => code === "queue-over-limit"))
    return "Every queue is over your limit right now. This is the shortest.";
  const { exposure, usualWaitMinutes: usual } = activity;
  const helpedBy = (factor: ScoreFactor) =>
    scoreParts.some((part) => part.factor === factor && part.points > 0);
  const rain = weather.status === "known" ? weather.rain : null;
  const isRaining = rain !== null && toMs(rain.from) <= toMs(now) && toMs(now) <= toMs(rain.until);
  const wait = waitMinutes ?? 0;
  const reasons = [
    ...(isRaining && exposure === "indoor" ? ["it's indoors"] : []),
    ...(helpedBy("wished") ? ["it's on your wish list"] : []),
    ...(helpedBy("favourite") ? ["it's one of your favourites"] : []),
    ...(helpedBy("nearby") ? ["it's near your last stop"] : []),
    ...(usual !== null && usual - wait >= WORTH_SAYING_MINUTES
      ? [`the queue is usually about ${countMinutes(usual)}`]
      : wait <= SHORT_QUEUE_MINUTES
        ? ["the queue is short"]
        : []),
  ];
  const [reason = "it's the best of the live queues", second] = reasons;
  const free = nextBooking && `you're free until ${describeStart(nextBooking.commitment)}`;
  const parts = free ? [free, reason] : second ? [reason, second] : [reason];
  const checked =
    freshness.waits === "stale" ? ` ${describeAge(freshness.waitsAgeMinutes ?? 0)}` : "";
  return `${capitalise(parts.join(", and "))}.${checked}`;
}

const WORTH_SAYING_MINUTES = 10;
const SHORT_QUEUE_MINUTES = 20;

const describeStart = ({ title, startsAt }: Commitment) =>
  `${title} at ${formatParisTime(startsAt)}`;

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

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
