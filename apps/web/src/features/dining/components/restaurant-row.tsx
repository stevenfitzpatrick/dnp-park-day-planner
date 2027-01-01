import { ChevronRight } from "lucide-react";
import { InYourDay } from "@/features/day-plan/components/day-adding.tsx";
import type { When } from "@/features/day-plan/state/my-day.ts";
import { shortPrice } from "@/features/day-plan/utils/meal-cost.ts";
import { menuFor } from "../data/menus/index.ts";
import { RestaurantBadge } from "./restaurant-art.tsx";
import { OpenMenu } from "./restaurant-menu.tsx";
import { type Status, StatusLine } from "./restaurant-status.tsx";

const rowClass = "restaurant-row card-row min-h-[72px] py-2.5";

export function RestaurantRow({
  place,
  status,
  when,
}: {
  place: { id: string; name: string };
  status: Status | undefined;
  when: When | null;
}) {
  const menu = menuFor(place.id, place.name);
  const isClosed = status?.look === "closed";
  const row = (
    <>
      <span className={`badge ${isClosed ? "opacity-60 grayscale" : ""}`}>
        <RestaurantBadge place={place} size={52} />
      </span>
      <span className="name leading-snug">
        <span className={`block font-bold ${isClosed ? "text-muted" : ""}`}>{place.name}</span>{" "}
        {menu && <span className="block text-muted text-sm">{menu.food}</span>}
      </span>{" "}
      {status && <StatusLine status={status} />}{" "}
      {menu?.cost && (
        <span className="price text-sm leading-snug">
          <span className="whitespace-nowrap font-bold">{shortPrice(menu.cost.adult)}</span>{" "}
          <span className="text-muted">per adult</span>
        </span>
      )}{" "}
      {menu && (
        <span className="chevron text-accent">
          <ChevronRight aria-hidden="true" size={18} />
          <span className="sr-only">See menu</span>
        </span>
      )}
    </>
  );
  return (
    <li className="flex items-center gap-3">
      <div className="@container min-w-0 flex-1">
        {menu ? (
          <OpenMenu place={place} menu={menu} className={`${rowClass} rounded-xl hover:bg-paper`}>
            {row}
          </OpenMenu>
        ) : (
          <div className={rowClass}>{row}</div>
        )}
      </div>
      {when ? (
        <InYourDay thing={{ kind: "meal", placeId: place.id, name: place.name }} when={when} />
      ) : (
        <span className="w-[44px] shrink-0" />
      )}
    </li>
  );
}
