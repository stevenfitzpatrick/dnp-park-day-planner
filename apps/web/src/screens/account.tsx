import { UserRound } from "lucide-react";
import { useState } from "react";
import { type Account, signOut, startSignIn, useRememberedAccount } from "../state/account.ts";
import { useTrip } from "../state/trip-context.tsx";
import { AccountButton, Button, Panel } from "../ui/controls.tsx";
import { GoogleMark } from "../ui/google-mark.tsx";

export function HeaderAccount() {
  const { account } = useRememberedAccount();
  const [open, setOpen] = useState(false);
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
            <span className="sr-only">Your account, {account.name}</span>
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
      <Panel title={account ? "Your account" : "Sign in"} open={open} onOpenChange={setOpen}>
        {account ? (
          <SignedIn account={account} />
        ) : (
          <div className="space-y-3">
            <p>Only for people who have been invited.</p>
            <SignInWithGoogle />
          </div>
        )}
      </Panel>
    </>
  );
}

export function SignedIn({ account }: { account: Account }) {
  const { trip } = useTrip();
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
      {trip.stage === "own" && (
        <p>Your trip is only on this device for now. Saving it to your account comes next.</p>
      )}
      <Button onClick={leave}>{busy ? "Signing out…" : "Sign out"}</Button>
      <Problem>{failed && "We couldn't sign you out. Check your signal and try again."}</Problem>
    </div>
  );
}

export function SignInWithGoogle() {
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
      <p>Saving trips to your account and sharing them comes next.</p>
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
