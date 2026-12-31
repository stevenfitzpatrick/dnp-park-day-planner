import { useCallback, useSyncExternalStore } from "react";

type Jump = { id: string; top: number; arrived: boolean };

let jump: Jump | null = null;
const listeners = new Set<() => void>();
const tellAll = () => {
  for (const listener of listeners) listener();
};
const isAt = (top: number) => Math.abs(window.scrollY - top) < 2;

function onScroll() {
  if (jump?.arrived && !isAt(jump.top)) jump = null;
  tellAll();
}

function onScrollEnd() {
  if (jump && isAt(jump.top)) jump = { ...jump, arrived: true };
  tellAll();
}

function onTakeover() {
  jump = null;
}

const watched = [
  ["scroll", onScroll],
  ["scrollend", onScrollEnd],
  ["resize", onScroll],
  ["wheel", onTakeover],
  ["touchmove", onTakeover],
  ["pointerdown", onTakeover],
  ["keydown", onTakeover],
] as const;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1)
    for (const [event, react] of watched) window.addEventListener(event, react, { passive: true });
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    jump = null;
    for (const [event, react] of watched) window.removeEventListener(event, react);
  };
}

const furthestScroll = () =>
  Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);

/** The reading line moves down the window as the page scrolls, so short last sections get a turn. */
function sectionAtReadingLine(ids: string[]) {
  const furthest = furthestScroll();
  const progress = furthest === 0 ? 0 : Math.min(1, window.scrollY / furthest);
  const line = window.innerHeight * (0.3 + 0.65 * progress);
  return (
    ids.findLast((id) => {
      const top = document.getElementById(id)?.getBoundingClientRect().top;
      return top !== undefined && top <= line;
    }) ?? ids[0]
  );
}

export const useSectionInView = (ids: string[]) =>
  useSyncExternalStore(
    subscribe,
    useCallback(() => jump?.id ?? sectionAtReadingLine(ids), [ids]),
  );

export function jumpToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  const clearOfHeader = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const wanted = section.getBoundingClientRect().top + window.scrollY - clearOfHeader;
  const top = Math.round(Math.min(furthestScroll(), Math.max(0, wanted)));
  jump = { id, top, arrived: isAt(top) };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: still ? "instant" : "smooth" });
  section.querySelector<HTMLElement>("h2, h3[tabindex], button")?.focus({ preventScroll: true });
  tellAll();
}
