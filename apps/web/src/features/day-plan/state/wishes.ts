import { type Wish, wishSchema } from "@planner/trip";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { createPersonalStore } from "@/features/trips/state/personal-store.ts";

export type { Wish };

const savedSchema = z.object({
  owner: z.string().nullable(),
  items: z.array(wishSchema),
  unsent: z.record(z.string(), wishSchema.nullable()),
});
const serverSchema = z.object({ wishes: z.array(wishSchema) });

const keyOf = ({ tripId, rideId }: Pick<Wish, "tripId" | "rideId">) => `${tripId}/${rideId}`;

const store = createPersonalStore<Wish[], Wish | null>({
  key: "park-day-planner:wishes",
  path: "/wishes",
  none: [],
  read: (saved) => savedSchema.safeParse(saved).data ?? null,
  write: (state) => state,
  withChange: (wishes, key, wish) => {
    const isChanged = (other: Wish) => keyOf(other) === key;
    if (!wish) return wishes.filter((other) => !isChanged(other));
    return wishes.some(isChanged)
      ? wishes.map((other) => (isChanged(other) ? wish : other))
      : [...wishes, wish];
  },
  allAsChanges: (wishes) => Object.fromEntries(wishes.map((wish) => [keyOf(wish), wish])),
  requestFor: (wish) =>
    wish
      ? {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: wish.name, day: wish.day }),
        }
      : { method: "DELETE" },
  readAnswer: (body) => serverSchema.parse(body).wishes,
});

export const wishes = {
  ...store,
  find: (tripId: string, rideId: string | null) =>
    store.current().items.find((wish) => wish.tripId === tripId && wish.rideId === rideId),
  save: (wish: Wish) => store.change(keyOf(wish), wish),
  remove: (wish: Pick<Wish, "tripId" | "rideId">) => store.change(keyOf(wish), null),
  forgetTrip: (tripId: string) => {
    for (const wish of store.current().items)
      if (wish.tripId === tripId) store.change(keyOf(wish), null);
  },
};

export function useWishes() {
  const { items, unsent } = useSyncExternalStore(store.subscribe, store.current);
  return { wishes: items, hasUnsent: Object.keys(unsent).length > 0 };
}
