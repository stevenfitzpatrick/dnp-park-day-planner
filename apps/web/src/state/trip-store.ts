import { parisDate } from "@planner/planning-engine";
import { PLAN_VERSION } from "@planner/trip";
import { z } from "zod";
import { call, checkAccount, currentAccount, onAccountChange, send } from "./account.ts";
import type { Clash } from "./combine.ts";
import { isSame } from "./same.ts";
import { loadTrip, saveTrip, TRIP_KEY } from "./storage.ts";
import { newTrip, onToday, type Trip, type TripAction, tripReducer } from "./trip.ts";
import {
  firstCopy,
  type Invitation,
  invitationSchema,
  isUnsent,
  LIBRARIES_KEY,
  type Library,
  loadLibraries,
  openNext,
  receive,
  type SavedTrip,
  type ServerTrip,
  saveLibraries,
  serverTripSchema,
  subjectOf,
} from "./trip-library.ts";

const SEND_AFTER = 800;
const TRY_AGAIN_AFTER = 30_000;
const MOST_ATTEMPTS = 5;

type Progress = "idle" | "sending" | "retrying" | "waiting" | "full";

export type TripState = {
  /** The trip that lives on this device only, or the one being added. */
  local: Trip;
  libraries: Library[];
  progress: Progress;
  /** An open trip has been deleted, or is no longer shared. */
  lostTrip: boolean;
  /** Trips other people want to share, waiting for a yes or no. */
  invitations: Invitation[];
};

const listSchema = z.object({
  trips: z.array(serverTripSchema),
  invitations: z.array(invitationSchema),
});
const outOfDateSchema = z.object({ current: serverTripSchema });

export const isBlank = ({ stage, plan }: Trip) => stage === "setup" && plan.dates === null;

export const libraryIn = ({ libraries }: TripState): Library | undefined =>
  libraries.find(({ isHidden }) => !isHidden);

export const openSaved = (state: TripState): SavedTrip | undefined => {
  const library = libraryIn(state);
  return library?.trips.find(({ id }) => id === library.openId);
};

export const openTripIn = (state: TripState): Trip => openSaved(state)?.trip ?? state.local;

export const hasUnsent = (state: TripState): boolean =>
  libraryIn(state)?.trips.some(isUnsent) ?? false;

const subjectChangedBy = (action: TripAction): string | undefined => {
  if (action.type === "set-visit") return "dates";
  if (action.type === "save-booking") return action.booking.id;
  return action.type === "remove-booking" ? action.id : undefined;
};

class Unreachable extends Error {}

export type TripStore = ReturnType<typeof createTripStore>;

export function createTripStore() {
  const load = (): TripState => ({
    local: loadTrip(),
    libraries: loadLibraries(),
    progress: "idle",
    lostTrip: false,
    invitations: [],
  });
  let state = load();
  const listeners = new Set<() => void>();
  const deleted = new Set<string>();
  const answered = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isSyncing = false;
  let syncAgain = false;

  const set = (change: Partial<TripState>) => {
    state = { ...state, ...change };
    if (change.local) saveTrip(change.local);
    if (change.libraries) saveLibraries(change.libraries);
    for (const listener of listeners) listener();
  };

  const setLibrary = (change: Partial<Library>) => {
    set({
      libraries: state.libraries.map((library) =>
        library.isHidden ? library : { ...library, ...change },
      ),
    });
  };

  const setSaved = (id: string, change: (saved: SavedTrip) => SavedTrip) =>
    setLibrary({
      trips: (libraryIn(state)?.trips ?? []).map((saved) =>
        saved.id === id ? change(saved) : saved,
      ),
    });

  const drop = (ids: string[]) => {
    const library = libraryIn(state);
    if (!library || ids.length === 0) return;
    const losesOpen = library.openId !== null && ids.includes(library.openId);
    setLibrary({
      openId: losesOpen ? null : library.openId,
      trips: library.trips.filter(({ id }) => !ids.includes(id)),
    });
    return losesOpen;
  };

  const isSignedInAs = (owner: string) => {
    const { answer, account } = currentAccount();
    return answer === "signed-in" && account?.email === owner && libraryIn(state)?.owner === owner;
  };

  const takeList = (list: ServerTrip[]) => {
    const library = libraryIn(state);
    if (!library) return;
    const trips = list.filter(({ id }) => !deleted.has(id));
    const known = new Map(library.trips.map((saved) => [saved.id, saved]));
    const isListed = new Set(trips.map(({ id }) => id));
    const gone = library.trips.filter(({ id, base }) => base !== null && !isListed.has(id));
    if (drop(gone.map(({ id }) => id))) set({ lostTrip: true });
    const next = [
      ...trips.map((server) => {
        const saved = known.get(server.id);
        return saved ? receive(saved, server) : firstCopy(server);
      }),
      ...library.trips.filter(({ id, base }) => base === null && !isListed.has(id)),
    ];
    const isFirstLook = library.trips.length === 0 && library.openId === null;
    setLibrary({
      trips: next,
      ...(isFirstLook &&
        isBlank(state.local) && { openId: openNext(next, parisDate(new Date().toISOString())) }),
    });
  };

  async function sendOne({ id, base, revision, trip: { plan } }: SavedTrip, owner: string) {
    const body = { plan, planVersion: PLAN_VERSION };
    const response =
      base === null
        ? await send("/trips", { id, ...body })
        : await send(`/trips/${id}`, { ...body, baseRevision: revision }, "PUT");
    if (!isSignedInAs(owner)) return;
    if (response.ok) {
      const server = serverTripSchema.parse(await response.json());
      const isMine = isSame(server.plan, plan);
      setSaved(id, (saved) =>
        isMine
          ? { ...saved, role: server.role, base: server.plan, revision: server.revision }
          : receive(base === null ? saved : { ...saved, base: plan }, server),
      );
      return;
    }
    const answer: unknown = await response.json();
    const outOfDate = outOfDateSchema.safeParse(answer);
    if (response.status === 409 && outOfDate.success) {
      setSaved(id, (saved) => receive(saved, outOfDate.data.current));
      return;
    }
    if (response.status === 404) {
      if (drop([id])) set({ lostTrip: true });
      return;
    }
    if (response.status === 409) {
      set({ progress: "full" });
      return;
    }
    if (response.status === 401 || response.status === 403) await checkAccount();
    throw new Unreachable();
  }

  async function syncOnce(owner: string) {
    const response = await call("/trips");
    if (response.status === 401 || response.status === 403) {
      await checkAccount();
      if (!isSignedInAs(owner)) return;
    }
    if (!response.ok) throw new Unreachable();
    const { trips, invitations } = listSchema.parse(await response.json());
    if (!isSignedInAs(owner)) return;
    set({ invitations: invitations.filter(({ id }) => !answered.has(id)) });
    takeList(trips);
    for (let attempt = 0; attempt < MOST_ATTEMPTS; attempt++) {
      const unsent = libraryIn(state)?.trips.filter(isUnsent) ?? [];
      if (unsent.length === 0) return;
      for (const { id } of unsent) {
        const saved = libraryIn(state)?.trips.find((trip) => trip.id === id);
        if (saved && isUnsent(saved)) await sendOne(saved, owner);
        if (!isSignedInAs(owner)) return;
      }
      if (state.progress === "full") return;
    }
  }

  async function sync(): Promise<void> {
    const owner = libraryIn(state)?.owner;
    if (!owner || !isSignedInAs(owner)) return;
    if (isSyncing) {
      syncAgain = true;
      return;
    }
    isSyncing = true;
    clearTimeout(timer);
    const attempt = state.progress === "idle" ? "sending" : "retrying";
    set({ progress: attempt });
    try {
      await syncOnce(owner);
      if (state.progress === attempt) set({ progress: hasUnsent(state) ? "waiting" : "idle" });
    } catch {
      set({ progress: "waiting" });
    }
    isSyncing = false;
    const isMoreToDo = syncAgain;
    syncAgain = false;
    if (state.progress === "waiting") syncLater(TRY_AGAIN_AFTER);
    else if (isMoreToDo) await sync();
  }

  const syncLater = (delay: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void sync(), delay);
  };

  const checkAgain = () => {
    const { account, answer } = currentAccount();
    if (!account || document.visibilityState === "hidden") return;
    void (answer === "signed-in" ? sync() : checkAccount());
  };

  const followAccount = () => {
    const { answer, account } = currentAccount();
    if (answer === "left" || answer === "removed") {
      if (libraryIn(state))
        set({
          libraries: state.libraries.filter(({ isHidden }) => isHidden),
          progress: "idle",
          invitations: [],
        });
      return;
    }
    if (answer !== "signed-in" || !account) return;
    if (libraryIn(state)?.owner !== account.email) {
      const own = state.libraries.find(({ owner }) => owner === account.email);
      const others = state.libraries.filter(
        (library) => library !== own && library.trips.some(isUnsent),
      );
      set({
        libraries: [
          { ...(own ?? { owner: account.email, openId: null, trips: [] }), isHidden: false },
          ...others.map((library) => ({ ...library, isHidden: true })),
        ],
        invitations: [],
      });
    }
    void sync();
  };

  const followOtherTabs = ({ key }: StorageEvent) => {
    if (key !== TRIP_KEY && key !== LIBRARIES_KEY) return;
    state = { ...load(), progress: state.progress, invitations: state.invitations };
    for (const listener of listeners) listener();
  };

  const start = () => {
    const stopFollowing = onAccountChange(followAccount);
    document.addEventListener("visibilitychange", checkAgain);
    window.addEventListener("online", checkAgain);
    window.addEventListener("storage", followOtherTabs);
    followAccount();
    return () => {
      stopFollowing();
      document.removeEventListener("visibilitychange", checkAgain);
      window.removeEventListener("online", checkAgain);
      window.removeEventListener("storage", followOtherTabs);
      clearTimeout(timer);
    };
  };
  let stop = () => {};

  const saveToAccount = () => {
    const { account } = currentAccount();
    const library = libraryIn(state);
    if (!account?.canCreateTrips || library?.owner !== account.email) return;
    const id = crypto.randomUUID();
    const saved: SavedTrip = {
      id,
      role: "owner",
      trip: state.local,
      base: null,
      revision: 0,
      clashes: [],
      datesReceived: 0,
    };
    setLibrary({ openId: id, trips: [...library.trips, saved] });
    set({ local: newTrip });
    void sync();
  };

  const answerInvitation = async (
    id: string,
    ask: () => Promise<Response>,
  ): Promise<"done" | "ended" | "unreachable"> => {
    try {
      const { ok, status } = await ask();
      if (!ok && status !== 404 && status !== 403) return "unreachable";
      answered.add(id);
      set({ invitations: state.invitations.filter((invitation) => invitation.id !== id) });
      return ok ? "done" : "ended";
    } catch {
      return "unreachable";
    }
  };

  const store = {
    current: () => state,

    subscribe(listener: () => void) {
      if (listeners.size === 0) stop = start();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },

    dispatch(action: TripAction, today: string) {
      const change = (trip: Trip) => tripReducer(onToday(trip, today), action);
      const open = openSaved(state);
      if (!open) {
        set({ local: change(state.local), lostTrip: false });
        if (action.type === "finish-setup" && state.local.stage === "own") saveToAccount();
        return;
      }
      const subject = subjectChangedBy(action);
      setSaved(open.id, (saved) => ({
        ...saved,
        trip: change(saved.trip),
        clashes: saved.clashes.filter((clash) => subjectOf(clash) !== subject),
      }));
      if (hasUnsent(state)) syncLater(SEND_AFTER);
    },

    saveToAccount,

    open(id: string | null) {
      setLibrary({ openId: id });
      set({ lostTrip: false });
    },

    keepTheirs(clash: Clash) {
      const open = openSaved(state);
      if (!open) return;
      setSaved(open.id, (saved) => ({
        ...saved,
        clashes: saved.clashes.filter((other) => subjectOf(other) !== subjectOf(clash)),
      }));
    },

    keepMine(clash: Clash, today: string) {
      if (clash.about === "booking") {
        store.dispatch(
          clash.mine
            ? { type: "save-booking", booking: clash.mine }
            : { type: "remove-booking", id: clash.id },
          today,
        );
        return;
      }
      const { dates, ...times } = clash.mine;
      const open = openSaved(state);
      if (!dates || !open) return store.keepTheirs(clash);
      store.dispatch({ type: "set-visit", ...times, dates }, today);
      setSaved(open.id, (saved) => ({ ...saved, datesReceived: saved.datesReceived + 1 }));
    },

    accept: (id: string) =>
      answerInvitation(id, async () => {
        const response = await send(`/invitations/${id}/accept`, {});
        if (!response.ok) return response;
        const trip = serverTripSchema.parse(await response.json());
        deleted.delete(trip.id);
        const others = (libraryIn(state)?.trips ?? []).filter((saved) => saved.id !== trip.id);
        setLibrary({ openId: trip.id, trips: [...others, firstCopy(trip)] });
        return response;
      }),

    turnDown: (id: string) => answerInvitation(id, () => send(`/invitations/${id}`, {}, "DELETE")),

    async leave(id: string): Promise<boolean> {
      try {
        const response = await send(`/trips/${id}/people/me`, {}, "DELETE");
        if (!response.ok && response.status !== 404) return false;
      } catch {
        return false;
      }
      deleted.add(id);
      drop([id]);
      return true;
    },

    async deleteOpen(): Promise<boolean> {
      const open = openSaved(state);
      if (!open) {
        set({ local: newTrip });
        return true;
      }
      try {
        const response = await send(`/trips/${open.id}`, {}, "DELETE");
        if (!response.ok && response.status !== 404) return false;
      } catch {
        if (open.base !== null) return false;
      }
      deleted.add(open.id);
      drop([open.id]);
      return true;
    },
  };
  return store;
}
