import { useSyncExternalStore } from "react";

const wide = () => matchMedia("(min-width: 48em) and (min-height: 30em)");

function subscribe(listener: () => void) {
  const query = wide();
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export const useWideScreen = () => useSyncExternalStore(subscribe, () => wide().matches === true);
