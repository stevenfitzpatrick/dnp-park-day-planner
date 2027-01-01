import { useSyncExternalStore } from "react";

let isOpen = false;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Kept outside the page, so the chat stays open from one page to the next. */
export const stardustPanel = {
  show: (next: boolean) => {
    isOpen = next;
    for (const listener of listeners) listener();
  },
};

export const useStardustOpen = () => useSyncExternalStore(subscribe, () => isOpen);
