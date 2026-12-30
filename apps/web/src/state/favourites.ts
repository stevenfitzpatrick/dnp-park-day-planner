import { useSyncExternalStore } from "react";
import { z } from "zod";
import { feedIdByRide } from "../data/ride-feed.ts";
import { call, checkAccount, currentAccount, onAccountChange } from "./account.ts";
import { TRIP_KEY } from "./storage.ts";

const KEY = "park-day-planner:favourites";
const TRY_AGAIN_AFTER = 30_000;

const favouritesSchema = z.object({
  /** The account these belong to. Null while they are only on this device. */
  owner: z.string().nullable(),
  /** The live feed's ride ids. */
  rideIds: z.array(z.string()),
  /** Changes the account hasn't had yet: true to add a ride, false to take it off. */
  unsent: z.record(z.string(), z.boolean()),
});
type Favourites = z.infer<typeof favouritesSchema>;

export const hasUnsentFavourites = ({ unsent }: Favourites) => Object.keys(unsent).length > 0;

const none: Favourites = { owner: null, rideIds: [], unsent: {} };

const tripWithFavouritesSchema = z.object({
  plan: z.object({ preferences: z.object({ favouriteIds: z.array(z.string()) }) }),
});
const serverSchema = z.object({ rideIds: z.array(z.string()) });

const readKey = (key: string): unknown => JSON.parse(localStorage.getItem(key) ?? "null");

/** Favourites used to be part of the trip, under our own ride ids. */
function favouritesFromTrip(): Favourites {
  const trip = tripWithFavouritesSchema.safeParse(readKey(TRIP_KEY));
  if (!trip.success) return none;
  const rideIds = trip.data.plan.preferences.favouriteIds.flatMap((id) => feedIdByRide[id] ?? []);
  return { ...none, rideIds };
}

function load(): Favourites {
  try {
    const saved = favouritesSchema.safeParse(readKey(KEY));
    return saved.success ? saved.data : favouritesFromTrip();
  } catch {
    return none;
  }
}

function save(favourites: Favourites) {
  try {
    localStorage.setItem(KEY, JSON.stringify(favourites));
  } catch {
    return;
  }
}

const withChange = (rideIds: string[], id: string, isFavourite: boolean) => {
  const others = rideIds.filter((other) => other !== id);
  return isFavourite ? [...others, id] : others;
};

class Unreachable extends Error {}

function createFavouritesStore() {
  let state: Favourites | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isSyncing = false;
  const listeners = new Set<() => void>();

  const current = () => {
    state ??= load();
    return state;
  };

  const show = (next: Favourites) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const set = (next: Favourites) => {
    save(next);
    show(next);
  };

  const isSignedInAs = (owner: string) => {
    const { answer, account } = currentAccount();
    return answer === "signed-in" && account?.email === owner && current().owner === owner;
  };

  async function ask(path: string, method: string) {
    const response = await call(`/favourites${path}`, { method });
    if (response.status === 401 || response.status === 403) await checkAccount();
    const isAnswered = response.ok || [400, 404, 409].includes(response.status);
    if (!isAnswered) throw new Unreachable();
    return response;
  }

  async function sendChanges(owner: string) {
    for (;;) {
      const [change] = Object.entries(current().unsent);
      if (!change) return;
      const [id, isFavourite] = change;
      await ask(`/${id}`, isFavourite ? "PUT" : "DELETE");
      if (!isSignedInAs(owner)) return;
      if (current().unsent[id] !== isFavourite) continue;
      const { [id]: _, ...unsent } = current().unsent;
      set({ ...current(), unsent });
    }
  }

  async function sync() {
    const { owner } = current();
    if (!owner || !isSignedInAs(owner) || isSyncing) return;
    isSyncing = true;
    clearTimeout(timer);
    try {
      await sendChanges(owner);
      const { rideIds } = serverSchema.parse(await (await ask("", "GET")).json());
      if (isSignedInAs(owner)) {
        const { unsent } = current();
        const combined = Object.entries(unsent).reduce(
          (ids, [id, isFavourite]) => withChange(ids, id, isFavourite),
          rideIds,
        );
        set({ owner, rideIds: combined, unsent });
      }
    } catch {
      timer = setTimeout(() => void sync(), TRY_AGAIN_AFTER);
      return;
    } finally {
      isSyncing = false;
    }
    if (hasUnsentFavourites(current())) await sync();
  }

  const followAccount = () => {
    const { answer, account } = currentAccount();
    const { owner, rideIds } = current();
    if ((answer === "left" || answer === "removed") && owner) set(none);
    if (answer !== "signed-in" || !account) return;
    if (owner === null)
      set({
        owner: account.email,
        rideIds,
        unsent: Object.fromEntries(rideIds.map((id) => [id, true])),
      });
    else if (owner !== account.email) set({ ...none, owner: account.email });
    void sync();
  };

  const syncWhenShown = () => {
    if (document.visibilityState === "visible") void sync();
  };

  const followOtherTabs = ({ key }: StorageEvent) => {
    if (key === KEY) show(load());
  };

  const start = () => {
    const stopFollowing = onAccountChange(followAccount);
    document.addEventListener("visibilitychange", syncWhenShown);
    window.addEventListener("online", syncWhenShown);
    window.addEventListener("storage", followOtherTabs);
    save(current());
    followAccount();
    return () => {
      stopFollowing();
      document.removeEventListener("visibilitychange", syncWhenShown);
      window.removeEventListener("online", syncWhenShown);
      window.removeEventListener("storage", followOtherTabs);
      clearTimeout(timer);
    };
  };
  let stop = () => {};

  return {
    current,

    subscribe(listener: () => void) {
      if (listeners.size === 0) stop = start();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },

    choose(id: string, isFavourite: boolean) {
      const { owner, rideIds, unsent } = current();
      set({
        owner,
        rideIds: withChange(rideIds, id, isFavourite),
        unsent: owner ? { ...unsent, [id]: isFavourite } : unsent,
      });
      void sync();
    },

    forget() {
      state = undefined;
    },
  };
}

export const favourites = createFavouritesStore();

export const useFavourites = () => useSyncExternalStore(favourites.subscribe, favourites.current);

const rideByFeedId = new Map(Object.entries(feedIdByRide).map(([id, feedId]) => [feedId, id]));

/** The made-up park a trip is planned in knows only some rides, under our own ids. */
export const toPlannerIds = (rideIds: string[]) =>
  rideIds.flatMap((id) => rideByFeedId.get(id) ?? []);
