import type { z } from "zod";

export const TRIP_KEY = "park-day-planner:trip";
export const THEME_KEY = "park-day-planner:theme";
const STARS_KEY = "park-day-planner:stars";

export function readStored<T>(key: string, schema: z.ZodType<T>): T | undefined {
  try {
    return schema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null")).data;
  } catch {
    return undefined;
  }
}

export type Theme = "light" | "dark";

export function loadStarsPaused(): boolean {
  try {
    return localStorage.getItem(STARS_KEY) === "paused";
  } catch {
    return false;
  }
}

export function saveStarsPaused(paused: boolean): void {
  try {
    localStorage.setItem(STARS_KEY, paused ? "paused" : "moving");
  } catch {
    return;
  }
}

export function loadTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme | null): void {
  try {
    if (theme) localStorage.setItem(THEME_KEY, theme);
    else localStorage.removeItem(THEME_KEY);
  } catch {
    return;
  }
}
