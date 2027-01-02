import { PARKS } from "@planner/planning-engine";
import { type LucideIcon, MountainSnow } from "lucide-react";
import { FairyCastle } from "./fairy-castle-icon.ts";

export const parkTickets: ReadonlyMap<
  string,
  { name: string; shortName?: string; icon: LucideIcon }
> = new Map([
  [PARKS.disneyland.id, { name: PARKS.disneyland.shortName, icon: FairyCastle }],
  [PARKS.adventureWorld.id, { ...PARKS.adventureWorld, icon: MountainSnow }],
]);
