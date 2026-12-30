import { UserRound } from "lucide-react";
import { useState } from "react";
import { type Account, signOut, startSignIn, useRememberedAccount } from "../state/account.ts";
import { hasUnsentFavourites, useFavourites } from "../state/favourites.ts";
import { useTrips } from "../state/trip-context.tsx";
import { hasUnsent, libraryIn } from "../state/trip-store.ts";
import { AccountButton, Button, ConfirmButton, Panel } from "../ui/controls.tsx";
import { GoogleMark } from "../ui/google-mark.tsx";
import { AddTrip, SaveOffer, TripList } from "./trips.tsx";

export function HeaderAccount() {
  const { account } = useRememberedAccount();
  const { state } = useTrips();
  const hasSavedTrips = Boolean(libraryIn(state)?.trips.length);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <AccountButton onPress={() => setOpen(true)}>
        {account ? (
          <>
            <span
              aria-hidden="true"
              className="grid size-[36px] place-items-center rounded-full border border-white/70 font-bold desk:size-auto desk:min-w-5 desk:border-0"
            >
              {[...account.name][0]?.toUpperCase()}
            </span>
            <span className="sr-only">Your account and trips, {account.name}</span>
          </>
        ) : (
          <>
            <UserRound aria-hidden="true" size={20} className="desk:hidden" />
            <span className="whitespace-nowrap font-semibold text-xs leading-none desk:text-base desk:leading-normal">
              Sign in
            </span>
          </>
        )}
      </AccountButton>
      <Panel title={account ? "Your trips" : "Sign in"} open={open} onOpenChange={setOpen}>
        {account ? (
          <div className="space-y-4">
            <TripList onPress={close} />
            <SaveOffer />
            <AddTrip onPress={close} />
            <SignedIn account={account} />
          </div>
        ) : (
          <div className="space-y-3">
            {hasSavedTrips && <TripList onPress={close} />}
            <p>Only for people who have been invited.</p>
            <SignInWithGoogle />
          </div>
        )}
      </Panel>
    </>
  );
}

export function SignedIn({ account }: { account: Account }) {
  const { state } = useTrips();
  const isUnsent = hasUnsentFavourites(useFavourites()) || hasUnsent(state);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(!(await signOut()));
    setBusy(false);
  };
  return (
    <div className="space-y-3">
      <div>
        <p className="font-semibold">{account.name}</p>
        <p className="wrap-anywhere text-muted text-sm">Signed in as {account.email}</p>
      </div>
      {isUnsent ? (
        <ConfirmButton
          label="Sign out"
          title="Sign out and lose changes?"
          description="Some changes haven't reached your account yet. Signing out takes your saved trips and favourites off this device, and those changes go with them."
          confirmLabel="Sign out"
          onConfirm={leave}
        />
      ) : (
        <Button onClick={leave}>{busy ? "Signing out…" : "Sign out"}</Button>
      )}
      <Problem>{failed && "We couldn't sign you out. Check your signal and try again."}</Problem>
    </div>
  );
}

export function SignInWithGoogle() {
  const { state } = useTrips();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const start = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    if (await startSignIn()) return;
    setFailed(true);
    setBusy(false);
  };
  return (
    <div className="space-y-3">
      {libraryIn(state) ? (
        <p>
          You've been signed out. Your trips are still on this device. Sign in again to save
          changes.
        </p>
      ) : (
        <p>Save your trips to your account, and open them on any device.</p>
      )}
      <div className="grid desk:flex">
        <Button onClick={start}>
          <GoogleMark /> {busy ? "Opening Google…" : "Sign in with Google"}
        </Button>
      </div>
      <Problem>
        {failed && "We couldn't open Google's sign-in. Check your signal and try again."}
      </Problem>
      <p className="text-muted text-sm">
        From Google we keep only your name, email address and account number. The rest of the app
        works without signing in.
      </p>
    </div>
  );
}

function Problem({ children }: { children: string | false }) {
  return (
    <p role="alert" className="font-semibold text-bad empty:hidden">
      {children}
    </p>
  );
}
