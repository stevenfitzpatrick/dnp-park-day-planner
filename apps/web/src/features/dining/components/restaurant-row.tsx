import { Check, Plus, Utensils } from "lucide-react";
import { useState } from "react";
import { InYourDay } from "@/features/day-plan/components/day-adding.tsx";
import type { When } from "@/features/day-plan/state/my-day.ts";
import { Button, buttonClass, CornerButton, SdkRow } from "@/shared/components/ui/button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { menuFor } from "../data/menus/index.ts";
import type { Menu } from "../data/menus/menu.ts";
import { RestaurantBadge } from "./restaurant-art.tsx";
import { OpenMenu } from "./restaurant-menu.tsx";
import { type Status, StatusLine } from "./restaurant-status.tsx";
import { useLook } from "./try-look.tsx";

const rowClass = "restaurant-row card-row min-h-[72px] py-2.5";

type Place = { id: string; name: string };

function PriceSign({ menu }: { menu: Menu }) {
  if (!menu.cost) return null;
  const middle = (menu.cost.adult.from + menu.cost.adult.to) / 2;
  const signs = middle < 20 ? 1 : middle < 40 ? 2 : 3;
  return (
    <span className="font-bold text-title">
      <span aria-hidden="true">
        {"€".repeat(signs)}
        <span className="opacity-30">{"€".repeat(3 - signs)}</span>
      </span>
      <span className="sr-only">Price {signs} out of 3</span>
      {" · "}
    </span>
  );
}

function AddButton({ place, when }: { place: Place; when: When }) {
  return (
    <InYourDay thing={{ kind: "meal", placeId: place.id, name: place.name }} when={when}>
      {(added, press) => (
        <Button variant="primary" onClick={press}>
          {added ? <Check aria-hidden="true" size={20} /> : <Plus aria-hidden="true" size={20} />}
          {added ? "In your day" : "Add to your day"}
        </Button>
      )}
    </InYourDay>
  );
}

const Choices = ({ place, menu, when }: { place: Place; menu?: Menu; when: When | null }) => (
  <div className="grid gap-3">
    {menu && (
      <OpenMenu place={place} menu={menu} className={buttonClass("secondary")}>
        <Utensils aria-hidden="true" size={20} />
        See menu
      </OpenMenu>
    )}
    {when && <AddButton place={place} when={when} />}
  </div>
);

export function RestaurantRow({
  place,
  status,
  when,
  isAdding,
}: {
  place: Place;
  status: Status | undefined;
  when: When | null;
  isAdding: boolean;
}) {
  const look = useLook();
  const [isOpen, setOpen] = useState(false);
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
            <PriceSign menu={menu} />
            {menu.food}
          </span>
        )}
      </span>{" "}
      {status && <StatusLine status={status} />}
    </>
  );
  const tapClass = `${rowClass} w-full rounded-xl hover:bg-paper`;
  const opensChoices = look === 2 || look === 5 || (look === 1 && !menu);

  return (
    <li>
      <div className="flex items-center gap-3">
        <div className="@container relative min-w-0 flex-1">
          {opensChoices ? (
            <SdkRow className={tapClass} onPress={() => setOpen(!isOpen)}>
              {row}
            </SdkRow>
          ) : menu ? (
            <OpenMenu
              place={place}
              menu={menu}
              className={tapClass}
              footer={look === 1 && when && <AddButton place={place} when={when} />}
            >
              {row}
            </OpenMenu>
          ) : (
            <div className={rowClass}>{row}</div>
          )}
          {look === 3 && when && (
            <InYourDay thing={{ kind: "meal", placeId: place.id, name: place.name }} when={when}>
              {(added, press) => (
                <span className="absolute top-1/2 left-[22px] z-1">
                  <CornerButton name={place.name} added={added} onPress={press} />
                </span>
              )}
            </InYourDay>
          )}
        </div>
        {look === 4 && isAdding && when && (
          <InYourDay thing={{ kind: "meal", placeId: place.id, name: place.name }} when={when} />
        )}
      </div>
      {look === 5 && isOpen && (
        <div className="pb-3">
          <Choices place={place} {...(menu && { menu })} when={when} />
        </div>
      )}
      {(look === 2 || (look === 1 && !menu)) && (
        <Panel title={place.name} open={isOpen} onOpenChange={setOpen}>
          <Choices place={place} {...(menu && { menu })} when={when} />
        </Panel>
      )}
    </li>
  );
}
