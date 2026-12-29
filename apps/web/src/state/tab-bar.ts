import { useSyncExternalStore } from "react";

export type TabBar = { shrunk: boolean; turnedAt: number };
type Page = { y: number; end: number };

/** Small enough to feel immediate, large enough to ignore a resting thumb. */
const DELIBERATE_PX = 24;
const NEAR_EDGE_PX = 40;

const open = (y: number): TabBar => ({ shrunk: false, turnedAt: y });

/** `turnedAt` is where the page last changed direction, so slow scrolling still adds up. */
export function afterScroll({ shrunk, turnedAt }: TabBar, page: Page): TabBar {
  const y = Math.min(Math.max(page.y, 0), page.end);
  if (y < NEAR_EDGE_PX || page.end - y < NEAR_EDGE_PX) return open(y);
  if (shrunk)
    return turnedAt - y > DELIBERATE_PX ? open(y) : { shrunk, turnedAt: Math.max(turnedAt, y) };
  return y - turnedAt > DELIBERATE_PX
    ? { shrunk: true, turnedAt: y }
    : { shrunk, turnedAt: Math.min(turnedAt, y) };
}

let bar = open(0);
const listeners = new Set<() => void>();

function change(next: TabBar) {
  bar = next;
  for (const listener of listeners) listener();
}

const followScroll = () =>
  change(
    afterScroll(bar, {
      y: window.scrollY,
      end: document.documentElement.scrollHeight - window.innerHeight,
    }),
  );

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("scroll", followScroll, { passive: true });
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("scroll", followScroll);
  };
}

export const openTabBar = () => change(open(window.scrollY));
export const useTabBarShrunk = () => useSyncExternalStore(subscribe, () => bar.shrunk);
