import {
  type Activity,
  type Condition,
  noOwnPicks,
  type Preferences,
  type Snapshot,
} from "../model.ts";
import { PARKS } from "../parks.ts";
import { parisTimeToInstant } from "../time.ts";

/** SYNTHETIC. The worked example from docs/product-brief.md. Not real waits, times or bookings. */
export const SAMPLE_DATE = "2026-06-10";
export const at = (time: string) => parisTimeToInstant(SAMPLE_DATE, time);

const smallWorld: Activity = {
  id: "small-world",
  name: "It's a Small World",
  areaId: "fantasyland",
  durationMinutes: 12,
  exposure: "indoor",
  intensity: "gentle",
  minHeightCm: null,
  usualWaitMinutes: null,
};
const dumbo: Activity = {
  id: "dumbo",
  name: "Dumbo",
  areaId: "fantasyland",
  durationMinutes: 3,
  exposure: "outdoor",
  intensity: "gentle",
  minHeightCm: null,
  usualWaitMinutes: null,
};
const peterPan: Activity = {
  id: "peter-pan",
  name: "Peter Pan's Flight",
  areaId: "fantasyland",
  durationMinutes: 4,
  exposure: "indoor",
  intensity: "gentle",
  minHeightCm: null,
  usualWaitMinutes: null,
};

export const referenceConditions: Record<string, Condition> = {
  "small-world": { status: "open", waitMinutes: 10 },
  dumbo: { status: "open", waitMinutes: 10 },
  "peter-pan": { status: "open", waitMinutes: 40 },
};

export const referenceSnapshot: Snapshot = {
  now: at("11:15"),
  currentAreaId: "fantasyland",
  lastAreaId: null,
  parks: [
    {
      id: PARKS.disneyland.id,
      name: PARKS.disneyland.name,
      hours: { opensAt: at("09:30"), closesAt: at("22:00") },
      earlyAccessFrom: at("08:30"),
    },
  ],
  ticketedParkIds: [PARKS.disneyland.id],
  areas: [
    { id: "main-street", name: "Main Street, U.S.A.", parkId: PARKS.disneyland.id },
    { id: "fantasyland", name: "Fantasyland", parkId: PARKS.disneyland.id },
  ],
  activities: [smallWorld, dumbo, peterPan],
  waitsObservedAt: at("11:14"),
  conditions: referenceConditions,
  travel: [
    { from: "fantasyland", to: "small-world", minutes: 3 },
    { from: "fantasyland", to: "fantasyland", minutes: 4 },
    { from: "small-world", to: "lunch-venue", minutes: 12 },
    { from: "fantasyland", to: "main-street", minutes: 10 },
  ],
  party: [
    { id: "adult-1", kind: "adult", label: "Adult 1", heightCm: null },
    { id: "adult-2", kind: "adult", label: "Adult 2", heightCm: null },
    { id: "child-1", kind: "child", label: "Child 1", heightCm: 122 },
    { id: "child-2", kind: "child", label: "Child 2", heightCm: 110 },
  ],
  commitments: [
    {
      id: "lunch",
      title: "lunch",
      kind: "meal",
      placeId: "lunch-venue",
      areaId: "main-street",
      startsAt: at("12:15"),
      durationMinutes: 60,
      arrivalBufferMinutes: 10,
    },
  ],
  performances: [],
  restaurants: [],
  ateAt: [],
  completedCommitmentIds: [],
  completedActivityIds: [],
  skippedActivityIds: [],
  weather: {
    status: "known",
    rain: { from: at("11:35"), until: at("13:00") },
    observedAt: at("11:10"),
  },
};

export const referencePreferences: Preferences = {
  ...noOwnPicks,
  dislikedIds: [],
  excludedIds: [],
  maxWaitMinutes: 30,
  tired: true,
  avoidThrills: false,
  avoidOutdoors: false,
};
