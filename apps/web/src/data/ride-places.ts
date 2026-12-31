import type { Activity } from "@planner/planning-engine";
import { type RideName, rideNames } from "./ride-facts.ts";

type RidePlace = { areaId: string; exposure: Activity["exposure"] };

const placesByArea: Record<string, Partial<Record<RideName, Activity["exposure"]>>> = {
  fantasyland: {
    "Snow White and the Seven Dwarfs": "indoor",
    "Casey Jr. Circus Train": "outdoor",
    "Dumbo the Flying Elephant": "outdoor",
    "It's a Small World": "indoor",
    "Lancelot's Carousel": "outdoor",
    "Storybook Land Canal Boats": "outdoor",
    "Pinocchio's Daring Journey": "indoor",
    "Mad Hatter's Tea Cups": "outdoor",
    "Peter Pan's Flight": "indoor",
  },
  discoveryland: {
    Autopia: "outdoor",
    "Buzz Lightyear Laser Blast": "indoor",
    "Mickey's PhilharMagic": "indoor",
    Orbitron: "outdoor",
    "Star Tours": "indoor",
    "Star Wars Hyperspace Mountain": "indoor",
  },
  frontierland: {
    "Big Thunder Mountain": "outdoor",
    "Phantom Manor": "indoor",
    "Thunder Mesa Riverboat Landing": "outdoor",
  },
  adventureland: {
    "Indiana Jones and the Temple of Peril": "outdoor",
    "Pirates of the Caribbean": "indoor",
  },
  "avengers-campus": {
    "Avengers Assemble: Flight Force": "indoor",
    "Spider-Man W.E.B. Adventure": "indoor",
  },
  "worlds-of-pixar": {
    "Cars Race Rally": "outdoor",
    "Cars Road Trip": "outdoor",
    "Crush's Coaster": "unknown",
    "Ratatouille: The Adventure": "indoor",
    "RC Racer": "outdoor",
    "Slinky Dog Zigzag Spin": "outdoor",
    "Toy Soldiers Parachute Drop": "outdoor",
  },
  "world-premiere": {
    "Flying Carpets Over Agrabah": "outdoor",
    "The Twilight Zone Tower of Terror": "indoor",
  },
  "adventure-way": { "Tangled Spin": "outdoor" },
  "world-of-frozen": { "Frozen Ever After": "indoor" },
};

const placeByName = new Map(
  Object.entries(placesByArea).flatMap(([areaId, rides]) =>
    Object.entries(rides).map(([name, exposure]) => [name, { areaId, exposure }] as const),
  ),
);

export const ridePlaces: ReadonlyMap<string, RidePlace> = new Map(
  [...rideNames].flatMap(([id, name]) => {
    const place = placeByName.get(name);
    return place ? [[id, place] as const] : [];
  }),
);
