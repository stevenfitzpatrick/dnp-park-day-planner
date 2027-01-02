import type { Activity, Condition, Preferences, Snapshot, TravelLeg } from "../model.ts";
import { PARKS } from "../parks.ts";
import { walkMinutes } from "../travel.ts";
import { at, referencePreferences, referenceSnapshot } from "./reference.ts";

/**
 * SYNTHETIC. The worked example surrounded by a fuller two-park day for the demo app.
 * Ride names are real; every wait, duration, walk, show time and booking is invented.
 * Height rules are real and match the ones listed in the web app.
 */
const ride = (
  id: string,
  name: string,
  areaId: string,
  durationMinutes: number,
  exposure: Activity["exposure"],
  minHeightCm: Activity["minHeightCm"] = null,
  intensity: Activity["intensity"] = "gentle",
): Activity => ({
  id,
  name,
  areaId,
  durationMinutes,
  exposure,
  minHeightCm,
  intensity,
  usualWaitMinutes: null,
});

const extraActivities: Activity[] = [
  ride("carousel", "Lancelot's Carousel", "fantasyland", 3, "outdoor"),
  ride("tea-cups", "Mad Hatter's Tea Cups", "fantasyland", 3, "outdoor"),
  ride("pirates", "Pirates of the Caribbean", "adventureland", 10, "indoor"),
  ride("big-thunder", "Big Thunder Mountain", "frontierland", 4, "outdoor", 102, "thrill"),
  ride("buzz", "Buzz Lightyear Laser Blast", "discoveryland", 5, "indoor"),
  ride("ratatouille", "Ratatouille: The Adventure", "worlds-of-pixar", 5, "indoor"),
  ride("crush", "Crush's Coaster", "worlds-of-pixar", 3, "indoor", 107, "thrill"),
];

const extraConditions: Record<string, Condition> = {
  carousel: { status: "open", waitMinutes: 20 },
  "tea-cups": { status: "open", waitMinutes: 15 },
  pirates: { status: "open", waitMinutes: 35 },
  "big-thunder": { status: "open", waitMinutes: 45 },
  buzz: { status: "down", waitMinutes: null },
  ratatouille: { status: "open", waitMinutes: 50 },
  crush: { status: "closed", waitMinutes: null },
};

const addedAreas = [
  {
    id: "world-premiere",
    name: "World Premiere",
    parkId: PARKS.adventureWorld.id,
    near: "worlds-of-pixar",
    extra: 4,
  },
  {
    id: "avengers-campus",
    name: "Marvel Avengers Campus",
    parkId: PARKS.adventureWorld.id,
    near: "worlds-of-pixar",
    extra: 5,
  },
  {
    id: "adventure-way",
    name: "Adventure Way",
    parkId: PARKS.adventureWorld.id,
    near: "worlds-of-pixar",
    extra: 5,
  },
  {
    id: "world-of-frozen",
    name: "World of Frozen",
    parkId: PARKS.adventureWorld.id,
    near: "worlds-of-pixar",
    extra: 9,
  },
  {
    id: "resort",
    name: "Disney Village or a hotel",
    parkId: "resort",
    near: "main-street",
    extra: 12,
  },
];

const coreAreas = [
  ...referenceSnapshot.areas,
  { id: "frontierland", name: "Frontierland", parkId: PARKS.disneyland.id },
  { id: "adventureland", name: "Adventureland", parkId: PARKS.disneyland.id },
  { id: "discoveryland", name: "Discoveryland", parkId: PARKS.disneyland.id },
  { id: "worlds-of-pixar", name: "Worlds of Pixar", parkId: PARKS.adventureWorld.id },
];

const coreTravel: TravelLeg[] = [
  ...referenceSnapshot.travel,
  { from: "main-street", to: "main-street", minutes: 3 },
  { from: "main-street", to: "frontierland", minutes: 7 },
  { from: "main-street", to: "adventureland", minutes: 8 },
  { from: "main-street", to: "discoveryland", minutes: 6 },
  { from: "main-street", to: "worlds-of-pixar", minutes: 18 },
  { from: "fantasyland", to: "frontierland", minutes: 10 },
  { from: "fantasyland", to: "adventureland", minutes: 8 },
  { from: "fantasyland", to: "discoveryland", minutes: 8 },
  { from: "fantasyland", to: "worlds-of-pixar", minutes: 26 },
  { from: "frontierland", to: "frontierland", minutes: 4 },
  { from: "frontierland", to: "adventureland", minutes: 5 },
  { from: "frontierland", to: "discoveryland", minutes: 12 },
  { from: "frontierland", to: "worlds-of-pixar", minutes: 23 },
  { from: "adventureland", to: "adventureland", minutes: 4 },
  { from: "adventureland", to: "discoveryland", minutes: 13 },
  { from: "adventureland", to: "worlds-of-pixar", minutes: 24 },
  { from: "discoveryland", to: "discoveryland", minutes: 4 },
  { from: "discoveryland", to: "worlds-of-pixar", minutes: 22 },
  { from: "worlds-of-pixar", to: "worlds-of-pixar", minutes: 4 },
];

const walkBetween = (from: string, to: string) =>
  walkMinutes(coreTravel, { id: from, areaId: from }, { id: to, areaId: to }) ?? 0;

const addedTravel: TravelLeg[] = addedAreas.flatMap((added, i) => [
  { from: added.id, to: added.id, minutes: 4 },
  ...coreAreas.map((core) => ({
    from: added.id,
    to: core.id,
    minutes: added.extra + (core.id === added.near ? 0 : walkBetween(added.near, core.id)),
  })),
  ...addedAreas.slice(i + 1).map((other) => ({
    from: added.id,
    to: other.id,
    minutes:
      added.extra +
      other.extra +
      (added.near === other.near ? 0 : walkBetween(added.near, other.near)),
  })),
]);

export const sampleSnapshot: Snapshot = {
  ...referenceSnapshot,
  parks: [
    ...referenceSnapshot.parks,
    {
      id: PARKS.adventureWorld.id,
      name: PARKS.adventureWorld.name,
      hours: { opensAt: at("09:30"), closesAt: at("21:00") },
      earlyAccessFrom: at("08:30"),
    },
  ],
  ticketedParkIds: [PARKS.disneyland.id, PARKS.adventureWorld.id],
  areas: [...coreAreas, ...addedAreas.map(({ id, name, parkId }) => ({ id, name, parkId }))],
  activities: [...referenceSnapshot.activities, ...extraActivities],
  conditions: { ...referenceSnapshot.conditions, ...extraConditions },
  travel: [...coreTravel, ...addedTravel],
  commitments: [
    ...referenceSnapshot.commitments,
    {
      id: "afternoon-show",
      title: "the afternoon show",
      kind: "show",
      placeId: "show-venue",
      areaId: "worlds-of-pixar",
      startsAt: at("16:00"),
      durationMinutes: 30,
      arrivalBufferMinutes: 20,
    },
  ],
};

export const samplePreferences: Preferences = referencePreferences;
