import { Castle, type LucideIcon, MountainSnow } from "lucide-react";

export const parkTickets: ReadonlyMap<string, { name: string; icon: LucideIcon }> = new Map([
  ["disneyland-park", { name: "Disneyland", icon: Castle }],
  ["adventure-world", { name: "Adventure World", icon: MountainSnow }],
]);
