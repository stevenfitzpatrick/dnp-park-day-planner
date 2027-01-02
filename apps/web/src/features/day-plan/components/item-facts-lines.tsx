import {
  FerrisWheel,
  Flag,
  type LucideIcon,
  Smile,
  Ticket,
  UserRound,
  Utensils,
  WandSparkles,
} from "lucide-react";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { FireworkIcon } from "@/features/resort/components/firework-icon.ts";
import { parkTickets } from "@/features/resort/components/park-tickets.ts";
import type { DayItem } from "../utils/day-plan.ts";
import { type ItemSource, type ItemType, itemFacts } from "../utils/item-facts.ts";

const typeIcons: Record<ItemType, LucideIcon> = {
  Ride: FerrisWheel,
  Food: Utensils,
  Meal: Utensils,
  "Character meal": Utensils,
  Show: ShowIcon,
  Parade: Flag,
  Fireworks: FireworkIcon,
  "Meet a character": Smile,
  "Premier Access": Ticket,
};

const sourceIcons: Record<ItemSource, LucideIcon> = {
  Suggested: WandSparkles,
  "Suggested by Stardust": WandSparkles,
  "Added by you": UserRound,
  Booked: Ticket,
};

export function ItemFactsLines({ item }: { item: DayItem }) {
  const { type, parkId, place, source } = itemFacts(item);
  const park = parkTickets.get(parkId ?? "");
  const TypeIcon = type && typeIcons[type];
  const SourceIcon = source && sourceIcons[source];
  return (
    <span className="mt-1 block text-muted text-sm">
      {(type || park) && (
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {TypeIcon && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-paper px-1.5 py-0.5 font-semibold text-ink text-xs">
              <TypeIcon aria-hidden="true" size={13} />
              {type}
            </span>
          )}{" "}
          {park && (
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap font-bold ${park.colour}`}
            >
              <park.icon aria-hidden="true" size={15} />
              {park.name}
            </span>
          )}
        </span>
      )}{" "}
      {place && <span className="block">{place}</span>}{" "}
      {SourceIcon && (
        <span className="mt-0.5 flex items-center gap-1 text-xs">
          <SourceIcon aria-hidden="true" size={12} className="shrink-0" />
          {source}
        </span>
      )}
    </span>
  );
}
