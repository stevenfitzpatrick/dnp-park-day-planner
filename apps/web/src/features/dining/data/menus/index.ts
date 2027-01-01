import { restaurantNameFor } from "@/services/themeparks/catalog/restaurant-facts.ts";
import { adventureWorld } from "./adventure-world.ts";
import { adventureland } from "./adventureland.ts";
import { discoveryland } from "./discoveryland.ts";
import { disneyVillage } from "./disney-village.ts";
import { fantasyland } from "./fantasyland.ts";
import { frontierland } from "./frontierland.ts";
import { hotelMenus } from "./hotels.ts";
import { mainStreet } from "./main-street.ts";
import type { Menu } from "./menu.ts";

const menus = new Map<string, Menu>(
  [
    mainStreet,
    frontierland,
    adventureland,
    fantasyland,
    discoveryland,
    adventureWorld,
    disneyVillage,
    hotelMenus,
  ].flatMap((group) => Object.entries(group)),
);

export const MENUS_CHECKED_ON = "30 December 2026";
export const menuNames = [...menus.keys()];
export const allMenus = [...menus.values()];
export const menuFor = (id: string, name: string) => menus.get(restaurantNameFor(id) ?? name);
