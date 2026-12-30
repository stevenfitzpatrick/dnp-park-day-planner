import { createContext, type ReactNode, useContext, useState } from "react";
import { useSearchParams } from "react-router";
import type { Trip } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import * as account from "./account.ts";
import {
  ADDING,
  type Design,
  newStore,
  openTripOf,
  PHONE,
  type SavedTrip,
  type Store,
  storeSchema,
  toDesign,
  tripsFor,
  withChanges,
} from "./account.ts";

const KEY = "park-day-planner:prototype-account";

function loadStore(trip: Trip, chosen: Design | undefined): Store {
  const parsed = storeSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  if (parsed.success) return { ...parsed.data, design: chosen ?? parsed.data.design };
  const fresh = newStore(chosen ?? "1");
  return trip.stage === "own" ? { ...fresh, phoneTrip: trip, openId: PHONE } : fresh;
}

const saveStore = (store: Store) => localStorage.setItem(KEY, JSON.stringify(store));

type Account = {
  store: Store;
  person: Store["person"];
  trips: SavedTrip[];
  openTrip: SavedTrip | undefined;
  isAdding: boolean;
  signingIn: boolean;
  setSigningIn: (open: boolean) => void;
  change: (change: (store: Store) => Store) => void;
  finishAdding: () => void;
  stopAdding: () => void;
};

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { trip, dispatch } = useTrip();
  const [params] = useSearchParams();
  const [stored, setStored] = useState(() => {
    const loaded = loadStore(trip, toDesign(params.get("design")));
    saveStore(loaded);
    return loaded;
  });
  const [signingIn, setSigningIn] = useState(false);
  const store = withChanges(stored, trip);
  const change: Account["change"] = (next) => {
    const changed = next(store);
    setStored(changed);
    saveStore(changed);
    if (changed.openId !== store.openId) dispatch({ type: "open", trip: openTripOf(changed) });
  };
  const trips = tripsFor(store);
  return (
    <AccountContext
      value={{
        store,
        person: store.person,
        trips,
        openTrip: trips.find(({ id }) => id === store.openId),
        isAdding: store.openId === ADDING,
        signingIn,
        setSigningIn,
        change,
        finishAdding: () => change((now) => account.finishAdding(now, trip)),
        stopAdding: () => change(account.stopAdding),
      }}
    >
      {children}
    </AccountContext>
  );
}

export function useAccount(): Account {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside AccountProvider");
  return value;
}
