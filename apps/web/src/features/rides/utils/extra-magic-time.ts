import { type Instant, minutesBetween, toMs } from "@planner/planning-engine";
import {
  type EarlyRide,
  type EarlyRideHours,
  isEarlyRide,
} from "@/services/themeparks/early-ride-hours.ts";
import { type ParkHours, SOON_MINUTES } from "@/services/themeparks/park-hours.ts";
import { type Queue, type QueuesNow, shortestFirst } from "@/services/themeparks/queues.ts";

type Session = {
  park: { id: string; name: string };
  startsAt: Instant;
  endsAt: Instant;
  opensToAllAt: Instant | null;
  hasStarted: boolean;
};
export type ExtraMagicTime = {
  phase: "soon" | "on";
  startsAt: Instant;
  endsAt: Instant;
  opensToAllAt: Instant | null;
  sessions: Session[];
};

const earliest = (times: Instant[]) => times.reduce((a, b) => (toMs(b) < toMs(a) ? b : a));
const latest = (times: Instant[]) => times.reduce((a, b) => (toMs(b) > toMs(a) ? b : a));

export function extraMagicTime(hours: ParkHours, now: Instant): ExtraMagicTime | null {
  if (hours.status !== "known") return null;
  const sessions = hours.parks.flatMap(({ park, days, earlyEntry }): Session[] => {
    const period = earlyEntry.find(({ closesAt }) => toMs(closesAt) > toMs(now));
    if (!period || minutesBetween(now, period.opensAt) > SOON_MINUTES) return [];
    const { opensAt: startsAt, closesAt: endsAt } = period;
    const opensToAllAt =
      days.find(({ opensAt }) => toMs(opensAt) > toMs(startsAt))?.opensAt ?? null;
    return [{ park, startsAt, endsAt, opensToAllAt, hasStarted: toMs(startsAt) <= toMs(now) }];
  });
  const started = sessions.filter(({ hasStarted }) => hasStarted);
  const relevant = started.length > 0 ? started : sessions;
  const [first, ...rest] = relevant;
  if (!first) return null;
  const opensTogether = rest.every(({ opensToAllAt }) => opensToAllAt === first.opensToAllAt);
  return {
    phase: started.length > 0 ? "on" : "soon",
    startsAt: earliest(relevant.map(({ startsAt }) => startsAt)),
    endsAt: latest(relevant.map(({ endsAt }) => endsAt)),
    opensToAllAt: opensTogether ? first.opensToAllAt : null,
    sessions,
  };
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en");

export function plannedRides(
  { park, startsAt, endsAt }: Session,
  hours: EarlyRideHours,
  queues: QueuesNow,
): EarlyRide[] {
  if (hours.status !== "known") return [];
  const refurbished = new Set(
    queues.status === "known"
      ? queues.rides.filter(({ status }) => status === "refurbishment").map(({ id }) => id)
      : [],
  );
  return hours.rides
    .flatMap(({ id, name, parkId, periods }) => {
      const period = periods.find(
        ({ opensAt, closesAt }) => toMs(opensAt) < toMs(endsAt) && toMs(closesAt) > toMs(startsAt),
      );
      return period && parkId === park.id && !refurbished.has(id)
        ? [{ id, name, opensAt: latest([period.opensAt, startsAt]) }]
        : [];
    })
    .toSorted(byName);
}

export type RideNow = Pick<Queue, "id" | "name" | "status" | "waitMinutes">;

export function ridesNow(session: Session, hours: EarlyRideHours, queues: QueuesNow): RideNow[] {
  const planned = plannedRides(session, hours, queues);
  const live = queues.status === "known" ? queues.rides : [];
  const reported = new Map(live.map((ride) => [ride.id, ride]));
  const plannedIds = new Set(planned.map(({ id }) => id));
  const alsoOpen = live.filter(
    ({ id, parkId, status }) =>
      status === "open" && parkId === session.park.id && !plannedIds.has(id) && isEarlyRide(id),
  );
  const rides = [
    ...planned.map(
      ({ id, name }): RideNow =>
        reported.get(id) ?? { id, name, status: "unknown", waitMinutes: null },
    ),
    ...alsoOpen,
  ];
  return [
    ...rides.filter(({ status }) => status === "open").toSorted(shortestFirst),
    ...rides.filter(({ status }) => status !== "open").toSorted(byName),
  ];
}
