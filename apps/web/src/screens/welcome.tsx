import type { ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useTrip } from "../state/trip-context.tsx";
import { Button } from "../ui/controls.tsx";
import { focusOnMount } from "../ui/focus.ts";
import { Hero, PageBody } from "../ui/hero.tsx";
import { Section } from "../ui/layout.tsx";
import { BookingsEditor } from "./trip/bookings-editor.tsx";
import { PartyFields } from "./trip/party-fields.tsx";
import { StayFields } from "./trip/stay-fields.tsx";
import { VisitForm } from "./trip/visit-form.tsx";

/** Navigation states: what brought someone here decides whether to move keyboard focus. */
export const FROM_SETUP = "from-setup";
export const FIRST_LOAD = "first-load";

type Step = "visit" | "people" | "stay" | "bookings";

const steps: Record<Step, { number: number; title: string; intro: string }> = {
  visit: {
    number: 1,
    title: "When are you going?",
    intro: "A few quick questions to fill in your plan. You can change the answers any time.",
  },
  people: {
    number: 2,
    title: "Who's going?",
    intro: "So we only suggest rides you can all go on together.",
  },
  stay: {
    number: 3,
    title: "Hotel and tickets",
    intro: "These decide how early you can get in, and which parks you can visit.",
  },
  bookings: {
    number: 4,
    title: "Anything booked?",
    intro: "We'll keep these safe and plan around them. You can add more later.",
  },
};

export function WelcomeScreen({ step }: { step: Step }) {
  const { trip, dispatch } = useTrip();
  const navigate = useNavigate();
  const { key, state } = useLocation();
  const isFirstLoad = key === "default" || state === FIRST_LOAD;
  if (trip.stage !== "setup") return <Navigate to="/app" replace state={FROM_SETUP} />;
  if (step !== "visit" && trip.plan.dates === null) return <Navigate to="/welcome" replace />;

  const { number, title, intro } = steps[step];
  const finish = () => dispatch({ type: "finish-setup" });
  const skipRest = (
    <Button variant="quiet" onClick={finish}>
      Skip the rest for now
    </Button>
  );
  return (
    <>
      <Hero size="page">
        <p className="font-semibold">Step {number} of 4</p>
        <h1
          key={step}
          ref={isFirstLoad ? undefined : focusOnMount}
          tabIndex={-1}
          className="pr-20 text-balance font-bold text-3xl focus-visible:outline-sun desk:pr-0 desk:text-5xl"
        >
          {title}
        </h1>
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
                <p className="mb-3">Look around with a made-up day. You can add your trip later.</p>
                <Button onClick={() => dispatch({ type: "use-sample" })}>Try a sample trip</Button>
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
              {skipRest}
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
              {skipRest}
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
