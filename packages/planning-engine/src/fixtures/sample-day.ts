import type { Activity, Condition, Preferences, Snapshot } from "../model.ts";
import { at, referencePreferences, referenceSnapshot } from "./reference.ts";

/**
 * SYNTHETIC. The worked example surrounded by a fuller two-park day for the demo app.
 * Ride names are real; every wait, duration, walk, height rule, show time and booking is invented.
 */
const ride = (
  id: string,
  name: string,
  areaId: string,
  durationMinutes: number,
  exposure: Activity["exposure"],
  minHeightCm: Activity["minHeightCm"] = null,
  intensity: Activity["intensity"] = "gentle",
): Activity => ({ id, name, areaId, durationMinutes, exposure, minHeightCm, intensity });

const extraActivities: Activity[] = [
  ride("carousel", "Le Carrousel de Lancelot", "fantasyland", 3, "outdoor"),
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

export const sampleSnapshot: Snapshot = {
  ...referenceSnapshot,
  parks: [
    ...referenceSnapshot.parks,
    {
      id: "adventure-world",
      name: "Disney Adventure World",
      hours: { opensAt: at("09:30"), closesAt: at("21:00") },
      earlyAccessFrom: at("08:30"),
    },
  ],
  ticketedParkIds: ["disneyland-park", "adventure-world"],
  areas: [
    ...referenceSnapshot.areas,
    { id: "frontierland", name: "Frontierland", parkId: "disneyland-park" },
    { id: "adventureland", name: "Adventureland", parkId: "disneyland-park" },
    { id: "discoveryland", name: "Discoveryland", parkId: "disneyland-park" },
    { id: "worlds-of-pixar", name: "Worlds of Pixar", parkId: "adventure-world" },
  ],
  activities: [...referenceSnapshot.activities, ...extraActivities],
  conditions: { ...referenceSnapshot.conditions, ...extraConditions },
  travel: [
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
  ],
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

/** Shown on the Today screen. The planner does not schedule shows yet. */
export const sampleShows = [
  {
    id: "parade",
    name: "Afternoon parade",
    areaId: "main-street",
    startTimes: [at("17:30")],
  },
  {
    id: "stage-show",
    name: "Stage show",
    areaId: "worlds-of-pixar",
    startTimes: [at("10:45"), at("13:30"), at("16:00")],
  },
  {
    id: "night-show",
    name: "Night-time spectacular",
    areaId: "main-street",
    startTimes: [at("22:00")],
  },
];

export const sampleRestaurants: {
  id: string;
  name: string;
  areaId: string;
  status: Condition["status"];
}[] = [
  { id: "sample-bistro", name: "Sample Bistro", areaId: "main-street", status: "open" },
  { id: "sample-grill", name: "Sample Grill", areaId: "frontierland", status: "closed" },
  { id: "sample-cafe", name: "Sample Café", areaId: "discoveryland", status: "unknown" },
];
