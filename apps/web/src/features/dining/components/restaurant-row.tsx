import { InYourDay } from "@/features/day-plan/components/day-adding.tsx";
import type { When } from "@/features/day-plan/state/my-day.ts";
import { priceSigns } from "@/features/day-plan/utils/meal-cost.ts";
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
        {menu && (
          <span className="block text-muted text-sm">
            {menu.cost && <PriceSigns signs={priceSigns(menu.cost.adult)} />}
            {menu.food}
          </span>
        )}
      </span>{" "}
      {status && <StatusLine status={status} />} {menu && <span className="sr-only">See menu</span>}
    </>
  );
  return (
    <li className="relative">
      <div className="@container">
        {menu ? (
          <OpenMenu place={place} menu={menu} className={`${rowClass} rounded-xl hover:bg-paper`}>
            {row}
          </OpenMenu>
        ) : (
          <div className={rowClass}>{row}</div>
        )}
      </div>
      {when && (
        <span className="absolute top-1/2 left-[22px]">
          <InYourDay
            thing={{ kind: "meal", placeId: place.id, name: place.name }}
            when={when}
            corner
          />
        </span>
      )}
    </li>
  );
}

function PriceSigns({ signs }: { signs: number }) {
  return (
    <>
      <span aria-hidden="true" className="font-bold text-title">
        {"€".repeat(signs)}
        <span className="opacity-30">{"€".repeat(3 - signs)}</span>
      </span>
      <span className="sr-only">Price {signs} out of 3,</span>
      <span aria-hidden="true"> · </span>
      <span className="sr-only"> </span>
    </>
  );
}
