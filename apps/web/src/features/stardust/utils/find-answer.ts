import {
  type Appetite,
  compareEvaluations,
  type Evaluation,
  formatParisTime,
  type Issue,
  type Performance,
  type Recommendation,
  type Restaurant,
} from "@planner/planning-engine";
import type { Idea, Ideas, stardustTools, ToolName } from "@planner/stardust";
import type { z } from "zod";
import type { DayItem, DayPlan } from "@/features/day-plan/utils/day-plan.ts";
import { formatPrice } from "@/features/day-plan/utils/meal-cost.ts";
import { findByName } from "@/features/day-plan/utils/place-search.ts";
import { showFacts } from "@/features/entertainment/data/show-facts.ts";
import {
  areaName,
  considerAll,
  type WhatsNextInput,
  whatsNext,
} from "@/features/recommendations/utils/whats-next.ts";
import { describeSky } from "@/features/weather/state/weather.ts";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import type { ToolPart } from "./tool-part.ts";

export type PlannerView = { input: WhatsNextInput; day: DayPlan };

type Tools = typeof stardustTools;
export type Answers = { [Name in ToolName]: z.infer<Tools[Name]["outputSchema"]> };
type Questions = { [Name in ToolName]: z.infer<Tools[Name]["inputSchema"]> };

const MOST_IDEAS = 6;

const withoutName = {
  meal: "your table",
  "character-meal": "your character meal",
  show: "your show",
  fireworks: "the fireworks",
  "character-meet": "your next plan",
  "premier-access": "your ride slot",
  ride: "a ride",
  other: "something they added",
};

/** What people type themselves can hold anyone's name, so only names we know are passed on. */
function publicName(
  { lands, performances }: WhatsNextInput,
  placeId: string | null | undefined,
  kind: keyof typeof withoutName,
): string {
  const restaurants = lands.flatMap(({ types }) => types.flatMap((type) => type.restaurants));
  return (
    rideNames.get(placeId ?? "") ??
    restaurants.find(({ id }) => id === placeId)?.name ??
    performances.find(({ code }) => code === placeId)?.name ??
    withoutName[kind]
  );
}

const withPublicNames = (input: WhatsNextInput): WhatsNextInput => ({
  ...input,
  day: {
    ...input.day,
    plans: input.day.plans.map((plan) => ({
      ...plan,
      title: publicName(input, plan.placeId, plan.kind),
    })),
  },
});

const ruledOutBy: Partial<Record<Issue["code"], string>> = {
  closed: "closed today",
  down: "not running right now",
  excluded: "on their never list",
  "avoids-thrills": "thrill rides are switched off for this trip",
  "avoids-outdoors": "outdoor rides are switched off for this trip",
  "no-ticket": "in a park their ticket doesn't cover today",
  "too-short": "someone in the group is too short",
  "queue-over-limit": "queue is over their limit",
  "outside-park-hours": "the park closes too soon",
  "misses-booking": "doesn't fit before their next booking",
  "height-unknown": "a child's height is missing from the trip",
  "status-unknown": "not known if it is running",
};

const shortId = (kind: Idea["kind"], id: string) => `${kind}-${id.slice(0, 8)}`;

function rideIdea({ activity, waitMinutes, issues }: Evaluation): Idea {
  const { id, name, areaId, exposure, minHeightCm, usualWaitMinutes } = activity;
  return {
    id: shortId("ride", id),
    kind: "ride",
    name,
    where: areaName(areaId),
    facts: [
      waitMinutes === null ? "queue not known" : `${waitMinutes} min queue`,
      ...(exposure === "indoor" ? ["indoors"] : exposure === "outdoor" ? ["outdoors"] : []),
      ...(typeof minHeightCm === "number" ? [`${minHeightCm} cm or taller`] : []),
      ...(usualWaitMinutes === null ? [] : [`usually ${usualWaitMinutes} min`]),
      ...issues.flatMap(({ code }) => ruledOutBy[code] ?? []),
    ],
    placeId: id,
    startsAt: null,
  };
}

const services = { counter: "quick service", buffet: "buffet", table: "table service" };

function foodIdea({
  id,
  name,
  areaId,
  parkId,
  service,
  closesAt,
  adultPriceFrom: from,
}: Restaurant): Idea {
  return {
    id: shortId("meal", id),
    kind: "meal",
    name,
    where: areaName(areaId ?? parkId),
    facts: [
      services[service],
      `open until ${formatParisTime(closesAt)}`,
      ...(from === null ? [] : [`from ${formatPrice({ from, to: from })} per adult`]),
    ],
    placeId: id,
    startsAt: null,
  };
}

function showIdea({ id, name, kind, parkId, startsAt, isLastToday }: Performance): Idea {
  const code = id.split(" ")[0] ?? id;
  const time = formatParisTime(startsAt);
  return {
    id: `${shortId("show", code)}-${time.replace(":", "")}`,
    kind: "show",
    name,
    where: showFacts(code)?.venue ?? areaName(parkId),
    facts: [`starts at ${time}`, kind, ...(isLastToday ? ["last time today"] : [])],
    placeId: code,
    startsAt,
  };
}

export function ideaFrom({ decision }: Recommendation): Idea | null {
  switch (decision.kind) {
    case "activity":
      return rideIdea(decision.ranked[0]);
    case "performance":
      return showIdea(decision.performance);
    case "meal":
      return foodIdea(decision.restaurant);
    default:
      return null;
  }
}

function notesOn({ freshness }: Recommendation): string[] {
  return [
    ...(freshness.waits === "stale"
      ? [`Queues were last checked ${freshness.waitsAgeMinutes} minutes ago`]
      : freshness.waits === "unavailable"
        ? ["Live queues are not known right now"]
        : []),
    "Walking times are not known",
  ];
}

const ideasFrom = (
  { now }: WhatsNextInput,
  result: Recommendation,
  ideas: Idea[],
  ifNone: string,
): Ideas => ({
  now: formatParisTime(now),
  ideas: ideas.slice(0, MOST_IDEAS),
  notes: [...(ideas.length === 0 ? [ifNone] : []), ...notesOn(result)],
});

const appetiteNotes: Record<Appetite, string> = {
  hungry: "They said they are hungry",
  "not-hungry": "They said they are not hungry right now",
};

function bestNow(input: WhatsNextInput): Answers["whatsNext"] {
  const next = whatsNext(input);
  const now = formatParisTime(input.now);
  if (!next)
    return {
      now,
      headline: "Nothing to suggest yet",
      reason: "The park hours and live queues are not known right now.",
      ideas: [],
      notes: [],
    };
  const { result, headline, body } = next;
  const idea = result.stage === "suggestion" ? ideaFrom(result) : null;
  return {
    now,
    headline,
    reason:
      result.decision.kind === "need-height"
        ? "A child's height is missing. They can add it on the Trip page."
        : body,
    ideas: idea ? [idea] : [],
    notes: [
      ...(input.appetite === null ? [] : [appetiteNotes[input.appetite]]),
      ...notesOn(result),
    ],
  };
}

function rides(input: WhatsNextInput, question: Questions["findRides"]): Ideas {
  const { indoorsOnly, gentleOnly, maxWaitMinutes } = question;
  const wishes = {
    ...(indoorsOnly && { avoidOutdoors: true }),
    ...(gentleOnly && { avoidThrills: true }),
    ...(maxWaitMinutes !== null && { maxWaitMinutes }),
  };
  const suitable = (repeats: "no-repeats" | "repeats") => {
    const result = considerAll(input, wishes, repeats);
    const feasible = result.evaluations
      .filter((ride) => ride.feasible)
      .filter(({ activity }) => !indoorsOnly || activity.exposure === "indoor")
      .sort(compareEvaluations);
    return { result, feasible };
  };
  const fresh = suitable("no-repeats");
  const { result, feasible } = fresh.feasible.length > 0 ? fresh : suitable("repeats");
  return ideasFrom(input, result, feasible.map(rideIdea), "No ride fits that right now");
}

function oneRide(input: WhatsNextInput, { name }: Questions["checkRide"]): Ideas {
  const result = considerAll(input, {}, "repeats");
  const all = result.evaluations.map((ride) => ({ name: ride.activity.name, ride }));
  const found = findByName(all, name).map(({ ride }) => rideIdea(ride));
  return ideasFrom(input, result, found.slice(0, 3), "The app has no ride with that name");
}

function food(input: WhatsNextInput, { service }: Questions["findFood"]): Ideas {
  const result = considerAll(input);
  const open = result.restaurants.filter((place) => service === "any" || place.service === service);
  return ideasFrom(
    input,
    result,
    open.map(foodIdea),
    "Nowhere like that is open with time to eat before their next booking",
  );
}

function shows(input: WhatsNextInput): Ideas {
  const result = considerAll(input);
  return ideasFrom(
    input,
    result,
    result.performances.map(showIdea),
    "Nothing else is showing today that fits",
  );
}

function wholeDay({ input, day }: PlannerView): Answers["seeDay"] {
  const describe = ({ entry, booking, kind, at, state }: DayItem) => ({
    time: at && formatParisTime(at),
    what: publicName(input, entry ? entry.placeId : booking.placeId, booking?.kind ?? kind),
    state,
  });
  const { weather, hours, now } = input;
  const parks = hours.status === "known" ? hours.parks : [];
  return {
    now: formatParisTime(now),
    day: [
      ...[...day.done, ...day.ahead].map(describe),
      ...input.wishes.flatMap(({ rideId }) => {
        const name = rideNames.get(rideId);
        return name
          ? [{ time: null, what: `${name}, on their wish list`, state: "planned" as const }]
          : [];
      }),
    ],
    parks: parks.flatMap(({ park, days }) => {
      const next = days.find(({ closesAt }) => Date.parse(closesAt) > Date.parse(now));
      if (!next) return [`${park.name}: hours not known`];
      const isOpen = Date.parse(next.opensAt) <= Date.parse(now);
      return [
        isOpen
          ? `${park.name}: open until ${formatParisTime(next.closesAt)}`
          : `${park.name}: closed, next opens at ${formatParisTime(next.opensAt)}`,
      ];
    }),
    weather:
      weather.status === "known"
        ? `${describeSky(weather.sky, weather.isDay)}, ${weather.temperatureC} degrees`
        : null,
  };
}

export type Lookup = Extract<ToolPart, { state: "input-available" }>;

/** Every answer comes from the planner, with nothing that says who is in the group. */
export function findAnswer({ type, input: question }: Lookup, view: PlannerView) {
  const input = withPublicNames(view.input);
  switch (type) {
    case "tool-whatsNext":
      return { tool: "whatsNext", output: bestNow(input) } as const;
    case "tool-findRides":
      return { tool: "findRides", output: rides(input, question) } as const;
    case "tool-checkRide":
      return { tool: "checkRide", output: oneRide(input, question) } as const;
    case "tool-findFood":
      return { tool: "findFood", output: food(input, question) } as const;
    case "tool-findShows":
      return { tool: "findShows", output: shows(input) } as const;
    case "tool-seeDay":
      return { tool: "seeDay", output: wholeDay({ ...view, input }) } as const;
  }
}
