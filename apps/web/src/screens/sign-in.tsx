import { Link, useSearchParams } from "react-router";
import { type AccountState, useAccount } from "../state/account.ts";
import { useTrip, useTrips } from "../state/trip-context.tsx";
import { everyTrip } from "../state/trip-store.ts";
import { focusPageHeading } from "../ui/focus.ts";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section } from "../ui/layout.tsx";
import { SignedIn, SignInWithGoogle } from "./account.tsx";
import { Invitations } from "./invitations.tsx";
import { SaveOffer } from "./trips.tsx";

const NOT_INVITED = {
  title: "This Google account hasn't been invited",
  body: "Ask whoever sent you the link to add the address you used, or sign in with another one. Invites nobody uses end after 14 days. We haven't created an account for you.",
};
const DID_NOT_WORK = {
  title: "Signing in didn't work",
  body: "Nothing was changed. Please try again.",
};
const REMOVED = {
  title: "Your access has been removed",
  body: "Ask whoever invited you if you think this is a mistake.",
};

function problemWith(error: string | null, answer: AccountState["answer"]) {
  if (answer === "removed") return REMOVED;
  if (error === null) return null;
  return error === "not_invited" ? NOT_INVITED : DID_NOT_WORK;
}

export function SignInScreen() {
  const { answer, account } = useAccount();
  const { trip } = useTrip();
  const { state } = useTrips();
  const [params] = useSearchParams();
  const problem = account ? null : problemWith(params.get("error"), answer);
  return (
    <>
      <PageTitle title="Sign in">Only for people who have been invited.</PageTitle>
      <PageBody>
        <div className="mx-auto max-w-[36rem] space-y-4">
          {problem && (
            <Section title={problem.title}>
              <p>{problem.body}</p>
            </Section>
          )}
          <Invitations />
          <Section title={account ? "You're signed in" : "Your Google account"}>
            <Body answer={answer} account={account} />
          </Section>
          {account && everyTrip(state).some(({ role }) => role === "device") && (
            <Section title="Save your trip?">
              <SaveOffer />
            </Section>
          )}
          {account && (
            <p>
              <Link
                viewTransition
                to="/trip"
                className="-mx-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-accent underline underline-offset-4"
              >
                {trip.stage === "own" ? "Go to your trip" : "Go to the Trip screen"}
              </Link>
            </p>
          )}
        </div>
      </PageBody>
    </>
  );
}

function Body({ answer, account }: AccountState) {
  if (account) return <SignedIn account={account} onDeleted={focusPageHeading} />;
  switch (answer) {
    case "checking":
      return <p role="status">Checking whether you're signed in…</p>;
    case "not-ready":
      return <p>Signing in isn't switched on yet.</p>;
    case "unreachable":
      return (
        <p>We can't reach the sign-in service. Check your signal, then open this page again.</p>
      );
    default:
      return <SignInWithGoogle />;
  }
}
