import { useSyncExternalStore } from "react";

export const clickLooks = [
  { id: "shrink", name: "Old", about: "Shrinks and fades, as on the live app" },
  { id: "tint", name: "1", about: "Soft tint: deepens in place" },
  { id: "down", name: "2", about: "Key press: dips straight down" },
  { id: "light", name: "3", about: "Warm light: glows from your finger" },
  { id: "edge", name: "4", about: "Lit edge: the outline lights up" },
  { id: "spark", name: "5", about: "Little stars: a sparkle at your finger" },
] as const;

export type ClickLook = (typeof clickLooks)[number]["id"];

const PRESSABLE = 'button:not(:disabled), [role="option"], [role="gridcell"]';
const FILLED = ".text-white, .text-on-accent, [data-pressed]";
const STARS = 5;

let look: ClickLook = "tint";
const watchers = new Set<() => void>();

const show = (next: ClickLook) => {
  look = next;
  document.documentElement.dataset.click = next;
  for (const tell of watchers) tell();
};

const piece = (className: string, angle: string) => {
  const element = document.createElement("span");
  element.className = className;
  element.style.setProperty("--angle", angle);
  return element;
};

const drawAtFinger = (event: PointerEvent) => {
  if (look !== "light" && look !== "spark") return;
  if (!(event.target instanceof Element)) return;
  const pressed = event.target.closest(PRESSABLE);
  if (!pressed) return;
  const { left, top, width, height } = pressed.getBoundingClientRect();
  const x = event.clientX - left;
  const y = event.clientY - top;
  const layer = document.createElement("span");
  layer.className = "click-layer";
  layer.dataset.effect = look;
  layer.dataset.filled = String(pressed.matches(FILLED));
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    borderRadius: getComputedStyle(pressed).borderRadius,
  });
  layer.style.setProperty("--x", `${x}px`);
  layer.style.setProperty("--y", `${y}px`);
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  layer.style.setProperty("--reach", `${reach * 1.2}px`);
  layer.append(
    ...(look === "light"
      ? [piece("click-light", "0deg")]
      : Array.from({ length: STARS }, (_, i) =>
          piece("click-star", `${(360 / STARS) * i - 90}deg`),
        )),
  );
  layer.addEventListener("animationend", () => layer.remove(), { once: true });
  (pressed.closest("dialog, [popover]") ?? document.body).append(layer);
};

export const clickEffects = {
  listen: () => {
    show(look);
    document.addEventListener("pointerdown", drawAtFinger, { passive: true });
  },
  show,
};

const watch = (tell: () => void) => {
  watchers.add(tell);
  return () => {
    watchers.delete(tell);
  };
};

export const useClickLook = () => useSyncExternalStore(watch, () => look);
