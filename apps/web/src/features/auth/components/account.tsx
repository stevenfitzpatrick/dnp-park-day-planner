import { UserRound } from "lucide-react";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { useMyDay } from "@/features/day-plan/state/my-day.ts";
import { useWishes } from "@/features/day-plan/state/wishes.ts";
import { useHasUnsentMarks } from "@/features/day-plan/utils/next-stop.ts";
import { useFavourites } from "@/features/rides/state/favourites.ts";
import { AddTrip, SaveOffer, TripList } from "@/features/trips/components/trips.tsx";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import { hasUnsent, libraryIn } from "@/features/trips/state/trip-store.ts";
import { AccountButton, Button } from "@/shared/components/ui/button.tsx";
import { ConfirmButton } from "@/shared/components/ui/confirm-button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { notify } from "@/shared/components/ui/notices.tsx";
import {
  type Account,
  deleteAccount,
  signOut,
  startSignIn,
  useRememberedAccount,
} from "../state/account.ts";
import { GoogleMark } from "./google-mark.tsx";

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
            <SignedIn account={account} onDeleted={close} />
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

const cannotSignOut = "We couldn't sign you out. Check your signal and try again.";

export function SignedIn({ account, onDeleted }: { account: Account; onDeleted: () => void }) {
  const { state } = useTrips();
  const favourites = useFavourites();
  const day = useMyDay();
  const wishList = useWishes();
  const hasUnsentMarks = useHasUnsentMarks();
  const isUnsent =
    favourites.hasUnsent ||
    day.hasUnsent ||
    wishList.hasUnsent ||
    hasUnsentMarks ||
    hasUnsent(state);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(!(await signOut()));
    setBusy(false);
  };
  const remove = async () => {
    if (!(await deleteAccount())) return false;
    flushSync(onDeleted);
    notify("success", "Your account is deleted", "Your saved trips and favourites went with it.");
    return true;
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
          description="Some changes haven't reached your account yet. Signing out takes your saved trips, favourites and days off this device, and those changes go with them."
          confirmLabel="Sign out"
          workingLabel="Signing out…"
          problem={cannotSignOut}
          onConfirm={signOut}
        />
      ) : (
        <Button onClick={leave}>{busy ? "Signing out…" : "Sign out"}</Button>
      )}
      <ConfirmButton
        label="Delete my account"
        title="Delete your account?"
        description={`Your account, saved trips and favourites are deleted for good. Anyone you share a trip with loses it too. Sign out on your other devices first, because they keep their own copy. ${account.isAppOwner ? "" : "To come back you'd need a new invite. "}This can't be undone.`}
        confirmLabel="Delete my account"
        workingLabel="Deleting…"
        problem="We couldn't delete your account. Check your signal and try again."
        onConfirm={remove}
      />
      <Problem>{failed && cannotSignOut}</Problem>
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

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="font-semibold text-bad empty:hidden">
      {children}
    </p>
  );
}
