import { type LucideIcon, MountainSnow } from "lucide-react";
import { FairyCastle } from "./fairy-castle-icon.ts";

export const parkTickets: ReadonlyMap<string, { name: string; icon: LucideIcon }> = new Map([
  ["disneyland-park", { name: "Disneyland", icon: FairyCastle }],
  ["adventure-world", { name: "Adventure World", icon: MountainSnow }],
]);
