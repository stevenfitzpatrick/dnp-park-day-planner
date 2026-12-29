import { useSyncExternalStore } from "react";

const SCROLLED_PX = 40;

function subscribe(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
}

export const useScrolled = () =>
  useSyncExternalStore(subscribe, () => window.scrollY > SCROLLED_PX);
