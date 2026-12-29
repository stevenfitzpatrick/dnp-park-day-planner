import type { ReactNode } from "react";
import { Navigate, useLocation, useNavigate, useOutletContext } from "react-router";
import { useTrip } from "../state/trip-context.tsx";
import { Button } from "../ui/controls.tsx";
import { focusOnMount } from "../ui/focus.ts";
import { Hero, PageBody } from "../ui/hero.tsx";
import { Section } from "../ui/layout.tsx";
import type { HeaderPreview } from "./header-options.tsx";
import { type SetupStep, setupSteps } from "./setup-steps.ts";
import { BookingsEditor } from "./trip/bookings-editor.tsx";
import { PartyFields } from "./trip/party-fields.tsx";
import { StayFields } from "./trip/stay-fields.tsx";
import { VisitForm } from "./trip/visit-form.tsx";

export const FROM_SETUP = "from-setup";
export const FIRST_LOAD = "first-load";
export type ShellContext = { isPageLoad: boolean; preview: HeaderPreview };

export function WelcomeScreen({ step }: { step: SetupStep["id"] }) {
  const { trip, dispatch } = useTrip();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { isPageLoad } = useOutletContext<ShellContext>();
  const isFirstLoad = isPageLoad || state === FIRST_LOAD;
  if (trip.stage !== "setup") return <Navigate to="/app" replace state={FROM_SETUP} />;
  if (step !== "visit" && trip.plan.dates === null) return <Navigate to="/welcome" replace />;

  const index = setupSteps.findIndex(({ id }) => id === step);
  const { title, intro } = setupSteps[index] ?? {};
  const finish = () => dispatch({ type: "finish-setup" });
  return (
    <>
      <Hero size="page" liveWeather={false}>
        <div className="setup-title space-y-1 desk:space-y-2">
          <p className="font-semibold">
            Step {index + 1} of {setupSteps.length}
          </p>
          <h1
            key={step}
            ref={isFirstLoad ? undefined : focusOnMount}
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
                <VisitForm onSaved={() => navigate("/welcome/people")}>
                  <Actions>
                    <Button type="submit" variant="primary">
                      Next
                    </Button>
                  </Actions>
                </VisitForm>
              </Section>
              <Section title="No trip booked?">
                <p>
                  Press Skip to look around with a made-up day. You can add your trip later from the
                  Trip screen.
                </p>
              </Section>
              <p className="text-muted text-sm">
                Your answers stay in this browser. They are never sent anywhere.
              </p>
            </>
          )}
          {step === "people" && (
            <Section title="Your group">
              <PartyFields />
              <Actions>
                <Button onClick={() => navigate("/welcome")}>Back</Button>
                <Button variant="primary" onClick={() => navigate("/welcome/stay")}>
                  Next
                </Button>
              </Actions>
            </Section>
          )}
          {step === "stay" && (
            <Section title="Your stay">
              <StayFields />
              <Actions>
                <Button onClick={() => navigate("/welcome/people")}>Back</Button>
                <Button variant="primary" onClick={() => navigate("/welcome/bookings")}>
                  Next
                </Button>
              </Actions>
            </Section>
          )}
          {step === "bookings" && (
            <Section title="Your bookings">
              <BookingsEditor>
                <Actions>
                  <Button onClick={() => navigate("/welcome/stay")}>Back</Button>
                  <Button variant="primary" onClick={finish}>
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
