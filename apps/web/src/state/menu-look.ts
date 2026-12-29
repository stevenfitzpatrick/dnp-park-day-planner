import { useSyncExternalStore } from "react";
import { z } from "zod";

export const menuLooks = [
  { id: "thread", name: "1 Gold thread" },
  { id: "thread-star", name: "1A Fairy star" },
  { id: "thread-shooting", name: "1C Shooting star" },
  { id: "spotlight", name: "13 Spotlight" },
  { id: "spotlight-stardust", name: "13E Stardust beam" },
] as const;

export type MenuLook = (typeof menuLooks)[number]["id"];

export const isTryingLooks = import.meta.env.DEV || import.meta.env.VERCEL_ENV === "preview";

const KEY = "park-day-planner:menu-look";
const lookSchema = z.enum(menuLooks.map(({ id }) => id));
const FIRST_LOOK: MenuLook = "thread";
const SCROLLED_PX = 40;

function saved(): MenuLook {
  try {
    return lookSchema.catch(FIRST_LOOK).parse(localStorage.getItem(KEY));
  } catch {
    return FIRST_LOOK;
  }
}

let look = saved();
const listeners = new Set<() => void>();

export function chooseMenuLook(next: MenuLook) {
  look = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // The choice still works until the page is closed.
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const onScroll = (listener: () => void) => {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
};

export const useMenuLook = () => useSyncExternalStore(subscribe, () => look);
export const useScrolled = () => useSyncExternalStore(onScroll, () => window.scrollY > SCROLLED_PX);
