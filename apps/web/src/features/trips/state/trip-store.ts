import { parisDate } from "@planner/planning-engine";
import { PLAN_VERSION } from "@planner/trip";
import { z } from "zod";
import {
  call,
  checkAccount,
  currentAccount,
  onAccountChange,
  send,
} from "@/features/auth/state/account.ts";
import { myDay } from "@/features/day-plan/state/my-day.ts";
import { wishes } from "@/features/day-plan/state/wishes.ts";
import { isOldRidePlan } from "@/features/day-plan/utils/old-ride-plans.ts";
import { loadTrip, saveTrip } from "@/features/trips/utils/trip-storage.ts";
import { TRIP_KEY } from "@/services/storage.ts";
import { isSame } from "@/shared/utils/same.ts";
import type { Clash } from "../utils/combine.ts";
import { newTrip, onToday, type Trip, type TripAction, tripReducer } from "../utils/trip.ts";
import {
  DEVICE_TRIPS_KEY,
  type DeviceTrip,
  loadDeviceTrips,
  saveDeviceTrips,
} from "./device-trips.ts";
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
  localId: string;
  /** More trips on this device only. At most one is still being added. */
  shelf: DeviceTrip[];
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

export type ListedTrip = { id: string; trip: Trip; role: SavedTrip["role"] | "device" };

/** Every finished trip, wherever it is kept. */
export const everyTrip = (state: TripState): ListedTrip[] => [
  ...[{ id: state.localId, trip: state.local }, ...state.shelf]
    .filter(({ trip }) => trip.stage === "own")
    .map((kept) => ({ ...kept, role: "device" as const })),
  ...(libraryIn(state)?.trips ?? []).map(({ id, trip, role }) => ({ id, trip, role })),
];

export const openTripId = (state: TripState): string => openSaved(state)?.id ?? state.localId;

export const isAddingTrip = (state: TripState): boolean =>
  [state.local, ...state.shelf.map(({ trip }) => trip)].some(
    (trip) => trip.stage === "setup" && !isBlank(trip),
  );

/** A trip whose dates aren't known yet could be on any day. */
const covers = ({ stage, plan: { dates } }: Trip, day: string) =>
  stage === "own" && (!dates || (day >= dates.first && day <= dates.last));

/** The trip a day belongs to. The open one comes first when several do. */
export function tripCovering(state: TripState, day: string): ListedTrip | undefined {
  const covering = everyTrip(state).filter(({ trip }) => covers(trip, day));
  const openId = openTripId(state);
  return (
    covering.find(({ id }) => id === openId) ??
    covering.find(({ trip }) => trip.plan.dates) ??
    covering[0]
  );
}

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
  const load = (): TripState => {
    const { localId, others } = loadDeviceTrips();
    return {
      local: loadTrip(),
      localId,
      shelf: others,
      libraries: loadLibraries(),
      progress: "idle",
      lostTrip: false,
      invitations: [],
    };
  };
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
    if (change.localId || change.shelf)
      saveDeviceTrips({ localId: state.localId, others: state.shelf });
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
    if (key !== TRIP_KEY && key !== DEVICE_TRIPS_KEY && key !== LIBRARIES_KEY) return;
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

  const canSaveToAccount = () => {
    const { account } = currentAccount();
    return account?.canCreateTrips === true && libraryIn(state)?.owner === account.email;
  };

  const addToLibrary = (added: DeviceTrip[], openId: string | null) => {
    const trips = added.map(
      ({ id, trip }): SavedTrip => ({
        id,
        role: "owner",
        trip,
        base: null,
        revision: 0,
        clashes: [],
        datesReceived: 0,
      }),
    );
    setLibrary({ openId, trips: [...(libraryIn(state)?.trips ?? []), ...trips] });
    void sync();
  };

  const putAside = (): DeviceTrip[] =>
    isBlank(state.local) ? state.shelf : [...state.shelf, { id: state.localId, trip: state.local }];

  const openOnDevice = (trip: Trip, id: string = crypto.randomUUID()) => {
    set({ local: trip, localId: id, shelf: putAside().filter((other) => other.id !== id) });
    setLibrary({ openId: null });
  };

  const saveToAccount = () => {
    if (!canSaveToAccount()) return;
    const isFinished = ({ trip }: DeviceTrip) => trip.stage === "own";
    const { local, localId, shelf } = state;
    const kept = [{ id: localId, trip: local }, ...shelf].filter(isFinished);
    if (kept.length === 0) return;
    const openId = openSaved(state)?.id ?? (local.stage === "own" ? localId : null);
    if (local.stage === "own") set({ local: newTrip, localId: crypto.randomUUID() });
    set({ shelf: shelf.filter((other) => !isFinished(other)) });
    addToLibrary(kept, openId);
  };

  /** What someone saved for a day goes with the last trip that day belonged to. */
  const forgetSavesOf = (id: string, { plan: { dates } }: Trip) => {
    wishes.forgetTrip(id);
    if (!dates) return;
    for (const entry of myDay.current().items) {
      const { day } = entry;
      if (day >= dates.first && day <= dates.last && !tripCovering(state, day))
        myDay.remove(entry.id);
    }
  };

  const clearLocal = () => set({ local: newTrip, localId: crypto.randomUUID() });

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
        const last = state.shelf.at(-1);
        if (action.type === "remove-trip" && last) openOnDevice(last.trip, last.id);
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

    open(id: string) {
      const shelved = state.shelf.find((other) => other.id === id);
      const isSaved = libraryIn(state)?.trips.some((saved) => saved.id === id);
      if (shelved) openOnDevice(shelved.trip, id);
      else if (isSaved) setLibrary({ openId: id });
      else if (id === state.localId) setLibrary({ openId: null });
      else return;
      set({ lostTrip: false });
    },

    /** For the start of a visit: today's trip, or the next one once the open one is over. */
    openForToday(today: string) {
      const open = openTripIn(state);
      const isAdding = open.stage === "setup" && !isBlank(open);
      if (isAdding || covers(open, today)) return;
      const isOver = !open.plan.dates || open.plan.dates.last < today;
      const firstDay = ({ trip }: ListedTrip) => trip.plan.dates?.first ?? "";
      const ahead = everyTrip(state)
        .filter((listed) => firstDay(listed) > today)
        .toSorted((a, b) => (firstDay(a) < firstDay(b) ? -1 : 1));
      const next = tripCovering(state, today) ?? (isOver ? ahead[0] : undefined);
      if (next) store.open(next.id);
    },

    /** Makes room for a further trip, or goes back to one that was only half added. */
    addAnother() {
      const halfAdded = state.shelf.find(({ trip }) => trip.stage === "setup");
      if (state.local.stage === "setup" && !isBlank(state.local)) setLibrary({ openId: null });
      else if (halfAdded) openOnDevice(halfAdded.trip, halfAdded.id);
      else openOnDevice(newTrip);
    },

    /** Opens the trip a day belongs to, or a new one of just that day with the same people. */
    openTripFor(day: string): { tripId: string; undoStart: (() => void) | null } {
      const covering = tripCovering(state, day);
      if (covering) {
        if (covering.id !== openTripId(state)) store.open(covering.id);
        return { tripId: covering.id, undoStart: null };
      }
      const before = openTripId(state);
      const { party, preferences } = openTripIn(state).plan;
      const plan = { ...newTrip.plan, dates: { first: day, last: day }, party, preferences };
      const trip: Trip = { ...newTrip, stage: "own", plan };
      const id = crypto.randomUUID();
      if (canSaveToAccount()) addToLibrary([{ id, trip }], id);
      else openOnDevice(trip, id);
      return {
        tripId: id,
        undoStart: () => {
          const started = everyTrip(state).find((listed) => listed.id === id);
          const isInUse =
            myDay.current().items.some((entry) => entry.day === day) ||
            wishes.current().items.some(({ tripId }) => tripId === id);
          if (!started || isInUse || !isSame(started.trip.plan, plan)) return;
          if (started.role === "device") {
            store.open(id);
            clearLocal();
          } else {
            deleted.add(id);
            drop([id]);
            void send(`/trips/${id}`, {}, "DELETE").catch(() => {});
          }
          store.open(before);
        },
      };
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
      const left = libraryIn(state)?.trips.find((saved) => saved.id === id);
      deleted.add(id);
      drop([id]);
      if (left) forgetSavesOf(id, left.trip);
      return true;
    },

    async deleteOpen(): Promise<boolean> {
      const open = openSaved(state);
      if (!open) {
        const { local, localId } = state;
        clearLocal();
        forgetSavesOf(localId, local);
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
      forgetSavesOf(open.id, open.trip);
      return true;
    },
  };
  const today = parisDate(new Date().toISOString());
  store.openForToday(today);
  for (const entry of myDay.current().items) {
    const tripId = tripCovering(state, entry.day)?.id;
    if (!tripId || !isOldRidePlan(entry, today)) continue;
    const { placeId: rideId, name, day } = entry;
    if (!wishes.find(tripId, rideId)) wishes.save({ tripId, rideId, name, day });
    myDay.remove(entry.id);
  }
  return store;
}
