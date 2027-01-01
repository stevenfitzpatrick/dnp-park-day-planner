import { rideFacts } from "@/services/themeparks/catalog/ride-facts.ts";
import type { Queue } from "@/services/themeparks/queues.ts";

const factsOf = ({ id }: Queue) => rideFacts.get(id);

export const hasSingleRider = (ride: Queue) =>
  ride.singleRider !== null || factsOf(ride)?.hasSingleRider === true;

export const hasPremierAccess = (ride: Queue) =>
  ride.premierAccess !== null || factsOf(ride)?.hasPremierAccess === true;

export const hasParentSwap = (ride: Queue) => factsOf(ride)?.hasParentSwap === true;

export const rideFilters = [
  { id: "single-rider", name: "Single rider", accepts: hasSingleRider },
  { id: "premier-access", name: "Premier Access", accepts: hasPremierAccess },
  {
    id: "no-height-limit",
    name: "No height limit",
    accepts: (ride: Queue) => factsOf(ride)?.minHeightCm === null,
  },
  {
    id: "thrill",
    name: "Thrill rides",
    accepts: (ride: Queue) => factsOf(ride)?.kind === "thrill",
  },
  { id: "parent-swap", name: "Parent swap", accepts: hasParentSwap },
] as const;

export type RideFilterId = (typeof rideFilters)[number]["id"];

export const passesFilters = (ride: Queue, chosen: readonly RideFilterId[]) =>
  rideFilters.every(({ id, accepts }) => !chosen.includes(id) || accepts(ride));
