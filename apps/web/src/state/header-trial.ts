const LIVE_APP = "dnp-park-day-planner.vercel.app";

export const layouts = [
  { id: "now", name: "As now" },
  { id: "1", name: "1" },
  { id: "2", name: "2" },
  { id: "3", name: "3" },
  { id: "4", name: "4" },
  { id: "5", name: "5" },
] as const;
export const icons = [
  { id: "words", name: "Words" },
  { id: "A", name: "A" },
  { id: "B", name: "B" },
  { id: "C", name: "C" },
  { id: "D", name: "D" },
  { id: "E", name: "E" },
] as const;
export const people = [
  { id: "out", name: "Signed out" },
  { id: "in", name: "Signed in" },
] as const;

export type HeaderTrial = {
  layout: (typeof layouts)[number]["id"];
  icon: (typeof icons)[number]["id"];
  person: (typeof people)[number]["id"];
};

const isPreview = location.hostname.endsWith(".vercel.app") && location.hostname !== LIVE_APP;
let trial: HeaderTrial | null = isPreview ? { layout: "2", icon: "E", person: "out" } : null;
const listeners = new Set<() => void>();

export const headerTrial = {
  current: () => trial,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  choose: (change: Partial<HeaderTrial>) => {
    if (!trial) return;
    trial = { ...trial, ...change };
    for (const listener of listeners) listener();
  },
};
