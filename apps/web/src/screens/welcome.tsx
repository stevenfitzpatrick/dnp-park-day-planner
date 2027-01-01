import type { ReactNode } from "react";
import { Navigate, useNavigate, useOutletContext } from "react-router";
import { useRememberedAccount } from "../state/account.ts";
import { isDayTrip } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Button } from "../ui/controls.tsx";
import { focusOnMount } from "../ui/focus.ts";
import { Hero, PageBody } from "../ui/hero.tsx";
import { Section } from "../ui/layout.tsx";
import { type SetupStep, stepsFor } from "./setup-steps.ts";
import { BookingsEditor } from "./trip/bookings-editor.tsx";
import { PartyFields } from "./trip/party-fields.tsx";
import { StayFields } from "./trip/stay-fields.tsx";
import { VisitForm } from "./trip/visit-form.tsx";

export type ShellContext = { isPageLoad: boolean };

export function WelcomeScreen({ step }: { step: SetupStep["id"] }) {
  const { trip, dispatch } = useTrip();
  const { account } = useRememberedAccount();
  const navigate = useNavigate();
  const goTo = (path: string) => navigate(path, { viewTransition: true });
  const { isPageLoad } = useOutletContext<ShellContext>();
  if (trip.stage !== "setup") return <Navigate to="/trip" replace />;
  if (step !== "visit" && trip.plan.dates === null) return <Navigate to="/welcome" replace />;

  const steps = stepsFor(trip.plan);
  const index = steps.findIndex(({ id }) => id === step);
  const { title, intro } = steps[index] ?? {};
  return (
    <>
      <Hero size="page" liveWeather={false}>
        <div className="setup-title space-y-1 desk:space-y-2">
          <p className="font-semibold">
            Step {index + 1} of {steps.length}
          </p>
          <h1
            key={step}
            ref={isPageLoad ? undefined : focusOnMount}
            tabIndex={-1}
            className="pr-20 text-balance font-bold text-3xl desk:pr-0 desk:text-5xl"
          >
            {title}
          </h1>
        </div>
        <p className="pr-28 text-pretty desk:pr-0">{intro}</p>
      </Hero>
      <PageBody>
        <div className="mx-auto max-w-[36rem] space-y-4">
          {step === "visit" && (
            <>
              <Section title="Your dates">
                <VisitForm isSetup onSubmitted={() => goTo("/welcome/people")}>
                  <Actions>
                    <Button type="submit" variant="primary">
                      Next
                    </Button>
                  </Actions>
                </VisitForm>
              </Section>
              <p className="text-muted text-sm">
                {account?.canCreateTrips
                  ? "Your trip is saved to your account when you finish."
                  : "Your trip is saved on this device only."}
              </p>
            </>
          )}
          {step === "people" && (
            <Section title="Your group">
              <PartyFields />
              <Actions>
                <Button onClick={() => goTo("/welcome")}>Back</Button>
                <Button variant="primary" onClick={() => goTo("/welcome/stay")}>
                  Next
                </Button>
              </Actions>
            </Section>
          )}
          {step === "stay" && (
            <Section title={isDayTrip(trip.plan) ? "Your tickets" : "Your stay"}>
              <StayFields />
              <Actions>
                <Button onClick={() => goTo("/welcome/people")}>Back</Button>
                <Button variant="primary" onClick={() => goTo("/welcome/bookings")}>
                  Next
                </Button>
              </Actions>
            </Section>
          )}
          {step === "bookings" && (
            <Section title="Your bookings">
              <BookingsEditor>
                <Actions>
                  <Button onClick={() => goTo("/welcome/stay")}>Back</Button>
                  <Button variant="primary" onClick={() => dispatch({ type: "finish-setup" })}>
                    See my plan
                  </Button>
                </Actions>
              </BookingsEditor>
            </Section>
          )}
        </div>
      </PageBody>
    </>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex gap-2 pt-4 *:flex-1">{children}</div>;
}
