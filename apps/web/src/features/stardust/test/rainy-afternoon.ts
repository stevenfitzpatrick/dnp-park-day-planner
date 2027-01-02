import { parisTimeToInstant } from "@planner/planning-engine";
import type { WhatsNextInput } from "@/features/recommendations/utils/whats-next.ts";
import type { Queue } from "@/services/themeparks/queues.ts";
import type { PlannerView } from "../utils/find-answer.ts";

const DAY = "2030-01-05";
export const at = (time: string) => parisTimeToInstant(DAY, time);
const NOW = at("15:00");
const PETER_PAN = "7c5b2c2d-1082-4e5c-b155-dc492db16e6e";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";

const ride = (id: string, waitMinutes: number, change: Partial<Queue> = {}): Queue => ({
  id,
  name: id,
  parkId: "disneyland-park",
  status: "open",
  waitMinutes,
  premierAccess: null,
  singleRider: null,
  statusSince: null,
  ...change,
});

export const input: WhatsNextInput = {
  now: NOW,
  hours: {
    status: "known",
    measuredAt: Date.parse(NOW),
    parks: [
      {
        park: { id: "disneyland-park", name: "Disneyland Park" },
        days: [{ opensAt: at("09:30"), closesAt: at("21:00") }],
        earlyEntry: [],
      },
    ],
  },
  queues: {
    status: "known",
    checkedAt: Date.parse(NOW),
    rides: [ride(PETER_PAN, 25), ride(DUMBO, 10), ride(BIG_THUNDER, 45)],
  },
  performances: [
    {
      code: "P1GS57",
      kind: "parade",
      name: "Example Parade",
      park: "Disneyland Park",
      startsAt: at("17:30"),
      durationMinutes: 20,
    },
  ],
  weather: {
    status: "known",
    sky: "rain",
    isDay: true,
    windy: false,
    temperatureC: 9,
    measuredAt: Date.parse(NOW),
  },
  lands: [],
  adultPriceOf: () => null,
  trip: null,
  favouriteIds: [],
  day: { doneRideIds: [], plannedIds: [], ateAt: [], plans: [], lastRideId: null, chosen: null },
  passedOver: [],
  showingId: null,
  appetite: null,
};
export const view: PlannerView = { input, day: { done: [], ahead: [] } };
