import { useState } from "react";
import { type Account, signOut, startSignIn, useRememberedAccount } from "../state/account.ts";
import { Button, Panel } from "../ui/controls.tsx";
import { GoogleMark } from "../ui/google-mark.tsx";

export function HeaderAccount() {
  const { account } = useRememberedAccount();
  const [open, setOpen] = useState(false);
  if (!account) return null;
  return (
    <>
      <Button variant="onNight" onClick={() => setOpen(true)}>
        <span aria-hidden="true" className="min-w-5 font-bold">
          {[...account.name][0]?.toUpperCase()}
        </span>
        <span className="sr-only">Your account, {account.name}</span>
      </Button>
      <Panel title="Your account" open={open} onOpenChange={setOpen}>
        <SignedIn account={account} />
      </Panel>
    </>
  );
}

export function SignedIn({ account }: { account: Account }) {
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
      <p>Your trip still stays on this phone only. Saving it to your account comes next.</p>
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
      <p>Open your trip on any phone, and share it with the people going with you.</p>
      <div className="grid">
        <Button onClick={start}>
          <GoogleMark /> {busy ? "Opening Google…" : "Sign in with Google"}
        </Button>
      </div>
      <Problem>{failed && "We couldn't reach Google. Check your signal and try again."}</Problem>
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
