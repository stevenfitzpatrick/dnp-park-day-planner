import { useSyncExternalStore } from "react";
import { z } from "zod";

const KEY = "park-day-planner:account";
const GIVE_UP_AFTER = 15_000;
const GOOGLE = "https://accounts.google.com/";

const accountSchema = z.object({
  email: z.string(),
  name: z.string(),
  isAppOwner: z.boolean(),
  canCreateTrips: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;

const googleSchema = z.object({ url: z.url().startsWith(GOOGLE) });

type Answer =
  "checking" | "signed-in" | "signed-out" | "left" | "removed" | "not-ready" | "unreachable";
export type AccountState = { answer: Answer; account: Account | null };

function loadAccount(): Account | null {
  try {
    const parsed = accountSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function saveAccount(account: Account | null) {
  try {
    if (account) localStorage.setItem(KEY, JSON.stringify(account));
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

export const call = (path: string, init?: RequestInit) =>
  fetch(`/api${path}`, { ...init, signal: AbortSignal.timeout(GIVE_UP_AFTER) });

export const send = (path: string, body: unknown, method = "POST") =>
  call(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const answers = new Map<number, Answer>([
  [401, "signed-out"],
  [403, "removed"],
  [503, "not-ready"],
]);

const listeners = new Set<() => void>();
let state: AccountState | undefined;
let isAsking = false;

export const currentAccount = (): AccountState => {
  state ??= { answer: "checking", account: loadAccount() };
  return state;
};

const show = (next: AccountState) => {
  if (next.account !== currentAccount().account) saveAccount(next.account);
  state = next;
  for (const listener of listeners) listener();
};

async function whoIsThis(): Promise<AccountState> {
  const remembered = currentAccount().account;
  try {
    const response = await call("/me");
    if (response.ok)
      return { answer: "signed-in", account: accountSchema.parse(await response.json()) };
    const answer = answers.get(response.status) ?? "unreachable";
    const isRefused = answer === "signed-out" || answer === "removed";
    return { answer, account: isRefused ? null : remembered };
  } catch {
    return { answer: "unreachable", account: remembered };
  }
}

export async function checkAccount() {
  if (isAsking) return;
  isAsking = true;
  show(await whoIsThis());
  isAsking = false;
}

export const onAccountChange = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const subscribeIfRemembered = (listener: () => void) => {
  if (currentAccount().account && currentAccount().answer === "checking") void checkAccount();
  return onAccountChange(listener);
};

const subscribeAndCheck = (listener: () => void) => {
  void checkAccount();
  return onAccountChange(listener);
};

/** Only asks the server about someone who has signed in here before, so other visitors never call it. */
export const useRememberedAccount = () =>
  useSyncExternalStore(subscribeIfRemembered, currentAccount);
export const useAccount = () => useSyncExternalStore(subscribeAndCheck, currentAccount);

const JUST_SIGNED_IN = "signed-in";

const pageToReturnTo = (path: string) => (path === "/sign-in" ? "/trip" : path);

export async function finishSignIn(): Promise<AccountState | null> {
  const address = new URL(window.location.href);
  if (!address.searchParams.has(JUST_SIGNED_IN)) return null;
  address.searchParams.delete(JUST_SIGNED_IN);
  window.history.replaceState(window.history.state, "", address);
  await checkAccount();
  return currentAccount();
}

export async function startSignIn(): Promise<boolean> {
  try {
    const response = await send("/auth/sign-in/social", {
      provider: "google",
      callbackURL: `${pageToReturnTo(window.location.pathname)}?${JUST_SIGNED_IN}`,
      errorCallbackURL: "/sign-in",
    });
    const parsed = googleSchema.safeParse(await response.json());
    if (!response.ok || !parsed.success) return false;
    window.location.assign(parsed.data.url);
    return true;
  } catch {
    return false;
  }
}

export async function signOut(): Promise<boolean> {
  try {
    const response = await send("/auth/sign-out", {});
    if (response.ok) show({ answer: "left", account: null });
    return response.ok;
  } catch {
    return false;
  }
}

export async function deleteAccount(): Promise<boolean> {
  try {
    const response = await send("/me", {}, "DELETE");
    if (response.ok) show({ answer: "left", account: null });
    return response.ok;
  } catch {
    return false;
  }
}

export function forgetAccount() {
  state = undefined;
  isAsking = false;
}
