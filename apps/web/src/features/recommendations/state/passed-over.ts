import { createStore } from "@/shared/utils/store.ts";

const FORGET_AFTER = 60 * 60_000;

const isRemembered = (at: number, now: number) => now - at < FORGET_AFTER;

const store = createStore<ReadonlyMap<string, number>>(new Map());

/** What someone asked not to see for now. Forgotten after an hour, or when the app is closed. */
export const passedOver = {
  replace: (ids: string[], now: number) =>
    store.set(
      new Map(
        ids.map((id) => {
          const at = store.current().get(id);
          return [id, at !== undefined && isRemembered(at, now) ? at : now];
        }),
      ),
    ),
};

export function usePassedOver(now: number): string[] {
  const current = store.useValue();
  return [...current].flatMap(([id, at]) => (isRemembered(at, now) ? [id] : []));
}
