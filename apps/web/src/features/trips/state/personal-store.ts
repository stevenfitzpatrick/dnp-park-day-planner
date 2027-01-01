import {
  call,
  checkAccount,
  currentAccount,
  onAccountChange,
} from "@/features/auth/state/account.ts";
import { isSame } from "@/shared/utils/same.ts";

const TRY_AGAIN_AFTER = 30_000;

export type Personal<Items, Change> = {
  /** The account these belong to. Null while they are only on this device. */
  owner: string | null;
  items: Items;
  /** Changes the account hasn't had yet, by the id they are about. */
  unsent: Record<string, Change>;
};

class Unreachable extends Error {}

export function createPersonalStore<Items, Change>({
  key,
  path,
  none,
  read,
  write,
  withChange,
  allAsChanges,
  requestFor,
  readAnswer,
}: {
  key: string;
  path: string;
  none: Items;
  /** Stored data is untrusted. Null when there is nothing readable. */
  read: (saved: unknown) => Personal<Items, Change> | null;
  write: (state: Personal<Items, Change>) => unknown;
  withChange: (items: Items, id: string, change: Change) => Items;
  allAsChanges: (items: Items) => Record<string, Change>;
  requestFor: (change: Change) => RequestInit;
  readAnswer: (body: unknown) => Items;
}) {
  type State = Personal<Items, Change>;
  const empty: State = { owner: null, items: none, unsent: {} };
  let state: State | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isSyncing = false;
  const listeners = new Set<() => void>();

  const load = (): State => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? "null")) ?? empty;
    } catch {
      return empty;
    }
  };

  const save = (next: State) => {
    try {
      localStorage.setItem(key, JSON.stringify(write(next)));
    } catch {
      return;
    }
  };

  const current = () => {
    state ??= load();
    return state;
  };

  const show = (next: State) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const set = (next: State) => {
    save(next);
    show(next);
  };

  const isSignedInAs = (owner: string) => {
    const { answer, account } = currentAccount();
    return answer === "signed-in" && account?.email === owner && current().owner === owner;
  };

  async function ask(suffix: string, init: RequestInit) {
    const response = await call(`${path}${suffix}`, init);
    if (response.status === 401 || response.status === 403) await checkAccount();
    const isAnswered = response.ok || [400, 404, 409].includes(response.status);
    if (!isAnswered) throw new Unreachable();
    return response;
  }

  async function sendChanges(owner: string) {
    for (;;) {
      const [change] = Object.entries(current().unsent);
      if (!change) return;
      const [id, sent] = change;
      await ask(`/${id}`, requestFor(sent));
      if (!isSignedInAs(owner)) return;
      const { [id]: latest, ...unsent } = current().unsent;
      if (isSame(latest, sent)) set({ ...current(), unsent });
    }
  }

  async function sync() {
    const { owner } = current();
    if (!owner || !isSignedInAs(owner) || isSyncing) return;
    isSyncing = true;
    clearTimeout(timer);
    try {
      await sendChanges(owner);
      const answer = readAnswer(await (await ask("", { method: "GET" })).json());
      if (isSignedInAs(owner)) {
        const { unsent } = current();
        const items = Object.entries(unsent).reduce(
          (combined, [id, change]) => withChange(combined, id, change),
          answer,
        );
        set({ owner, items, unsent });
      }
    } catch {
      timer = setTimeout(() => void sync(), TRY_AGAIN_AFTER);
      return;
    } finally {
      isSyncing = false;
    }
    if (Object.keys(current().unsent).length > 0) await sync();
  }

  const followAccount = () => {
    const { answer, account } = currentAccount();
    const { owner, items } = current();
    if ((answer === "left" || answer === "removed") && owner) set(empty);
    if (answer !== "signed-in" || !account) return;
    if (owner === null) set({ owner: account.email, items, unsent: allAsChanges(items) });
    else if (owner !== account.email) set({ ...empty, owner: account.email });
    void sync();
  };

  const syncWhenShown = () => {
    if (document.visibilityState === "visible") void sync();
  };

  const followOtherTabs = (event: StorageEvent) => {
    if (event.key === key) show(load());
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

    change(id: string, change: Change) {
      const { owner, items, unsent } = current();
      set({
        owner,
        items: withChange(items, id, change),
        unsent: owner ? { ...unsent, [id]: change } : unsent,
      });
      void sync();
    },

    forget() {
      state = undefined;
    },
  };
}
