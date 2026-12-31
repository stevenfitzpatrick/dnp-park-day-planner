import { useSyncExternalStore } from "react";

const FORGET_AFTER = 60 * 60_000;

let passed: ReadonlyMap<string, number> = new Map();
const listeners = new Set<() => void>();

const show = (next: ReadonlyMap<string, number>) => {
  passed = next;
  for (const listener of listeners) listener();
};

/** What someone asked not to see for now. Forgotten after an hour, or when the app is closed. */
export const passedOver = {
  replace: (ids: string[], now: number) =>
    show(new Map(ids.map((id) => [id, passed.get(id) ?? now]))),
  forget: () => show(new Map()),
};

export function usePassedOver(now: number): string[] {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => passed,
  );
  return [...current].flatMap(([id, at]) => (now - at < FORGET_AFTER ? [id] : []));
}
