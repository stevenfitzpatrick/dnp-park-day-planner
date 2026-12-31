import { PLAN_VERSION } from "@planner/trip";
import { call, send } from "../state/account.ts";
import { loadTheme, saveTheme } from "../state/storage.ts";
import type { Moment, Saved } from "./visitors.ts";

async function accepted(request: Promise<Response>) {
  const response = await request;
  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);
}

const save = ({ trips, entries, favouriteRideIds }: Saved) =>
  Promise.all([
    ...trips.map((plan) =>
      accepted(send("/trips", { id: crypto.randomUUID(), plan, planVersion: PLAN_VERSION })),
    ),
    ...entries.map(({ id, ...entry }) => accepted(send(`/day-entries/${id}`, entry, "PUT"))),
    ...favouriteRideIds.map((id) => accepted(call(`/favourites/${id}`, { method: "PUT" }))),
  ]);

function clearThisBrowser() {
  const theme = loadTheme();
  localStorage.clear();
  sessionStorage.clear();
  saveTheme(theme);
}

/** The sign-in and the saving go through the real API, so a visitor only holds what it accepts. */
export async function becomeVisitor({ id, opensAt, saved }: Moment, name: string, now: string) {
  if (saved) {
    await accepted(send("/test-visitors", { id, name }));
    await save(saved(now));
  } else {
    await accepted(send("/auth/sign-out", {}));
  }
  clearThisBrowser();
  window.location.assign(saved ? `${opensAt}?signed-in` : opensAt);
}
