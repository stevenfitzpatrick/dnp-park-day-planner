import type { ReactNode } from "react";
import { Navigate, useNavigate, useOutletContext } from "react-router";
import type { ShellContext } from "@/app/layout/app-shell.tsx";
import { Hero, PageBody } from "@/app/layout/hero.tsx";
import { type SetupStep, stepsFor } from "@/app/layout/setup-steps.ts";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { BookingsEditor } from "@/features/trips/components/bookings-editor.tsx";
import { PartyFields } from "@/features/trips/components/party-fields.tsx";
import { StayFields } from "@/features/trips/components/stay-fields.tsx";
import { VisitForm } from "@/features/trips/components/visit-form.tsx";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { isDayTrip } from "@/features/trips/utils/trip.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { focusOnMount } from "@/shared/utils/focus.ts";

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
              <Section title={isDayTrip(trip.plan) ? "Your date" : "Your dates"}>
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
            <Section title={isDayTrip(trip.plan) ? "Your parks" : "Your stay"}>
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
