import { loadTheme, saveTheme, THEME_KEY, type Theme } from "@/services/storage.ts";

const system = () => matchMedia("(prefers-color-scheme: dark)");
const systemTheme = (): Theme => (system().matches ? "dark" : "light");
const listeners = new Set<() => void>();

function pin(theme: Theme | null) {
  const { dataset } = document.documentElement;
  if (theme) dataset.theme = theme;
  else delete dataset.theme;
  for (const bar of document.querySelectorAll<HTMLMetaElement>("meta[data-bar]"))
    bar.media = theme
      ? bar.dataset.bar === theme
        ? "all"
        : "not all"
      : `(prefers-color-scheme: ${bar.dataset.bar})`;
  for (const listener of listeners) listener();
}

const followOtherTab = ({ key }: StorageEvent) => {
  if (key === THEME_KEY || key === null) pin(loadTheme());
};

export const theme = {
  current: (): Theme => {
    const pinned = document.documentElement.dataset.theme;
    return pinned === "light" || pinned === "dark" ? pinned : systemTheme();
  },
  restore: () => pin(loadTheme()),
  choose: (next: Theme) => {
    const choice = next === systemTheme() ? null : next;
    saveTheme(choice);
    pin(choice);
  },
  subscribe: (listener: () => void) => {
    const device = system();
    listeners.add(listener);
    device.addEventListener("change", listener);
    if (listeners.size === 1) window.addEventListener("storage", followOtherTab);
    return () => {
      listeners.delete(listener);
      device.removeEventListener("change", listener);
      if (listeners.size === 0) window.removeEventListener("storage", followOtherTab);
    };
  },
};
