import { type LucideIcon, MountainSnow } from "lucide-react";
import { FairyCastle } from "./fairy-castle-icon.ts";

export const parkTickets: ReadonlyMap<
  string,
  { name: string; shortName?: string; icon: LucideIcon }
> = new Map([
  ["disneyland-park", { name: "Disneyland", icon: FairyCastle }],
  ["adventure-world", { name: "Adventure World", shortName: "Adventure", icon: MountainSnow }],
]);
