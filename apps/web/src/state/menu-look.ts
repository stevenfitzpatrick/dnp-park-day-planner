import { useSyncExternalStore } from "react";
import { z } from "zod";

export const menuLooks = [
  { id: "today", name: "Today's menu" },
  { id: "thread", name: "1 Gold thread" },
  { id: "stardust", name: "3 Stardust" },
  { id: "glass", name: "7 Floating glass" },
  { id: "preview", name: "9 Live preview" },
  { id: "gliding", name: "10 Gliding tabs" },
  { id: "press", name: "11 Press-down" },
  { id: "island", name: "12 Shrinking island" },
  { id: "spotlight", name: "13 Spotlight" },
  { id: "stardust-preview", name: "3 + 9 together" },
] as const;

export type MenuLook = (typeof menuLooks)[number]["id"];

export const isTryingLooks = import.meta.env.DEV || import.meta.env.VERCEL_ENV === "preview";

const KEY = "park-day-planner:menu-look";
const lookSchema = z.enum(menuLooks.map(({ id }) => id));
const FIRST_LOOK: MenuLook = "today";
const SCROLLED_PX = 40;

function saved(): MenuLook {
  if (!isTryingLooks) return FIRST_LOOK;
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
export const hasPreview = (id: MenuLook) => id === "preview" || id === "stardust-preview";
