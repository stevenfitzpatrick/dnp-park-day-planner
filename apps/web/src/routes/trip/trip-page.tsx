import { Plus, Sparkles } from "lucide-react";
import { useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { useNavigate, useSearchParams } from "react-router";
import { PageBody, PageTitle } from "@/app/layout/hero.tsx";
import { Invitations } from "@/features/auth/components/invitations.tsx";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { ShareTrip } from "@/features/trips/components/share-trip.tsx";
import { SleepsToGo } from "@/features/trips/components/sleeps-to-go.tsx";
import { TripSummary } from "@/features/trips/components/trip-summary.tsx";
import { TripWeather } from "@/features/trips/components/trip-weather.tsx";
import {
  AddAnotherTrip,
  AddTrip,
  Clashes,
  LostTrip,
  OtherTrips,
  SaveOffer,
  TripList,
  useSaveNotice,
} from "@/features/trips/components/trips.tsx";
import { YourDays } from "@/features/trips/components/your-days.tsx";
import { useBookingDraft } from "@/features/trips/state/booking-draft.tsx";
import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import { everyTrip, openSaved, openTripId } from "@/features/trips/state/trip-store.ts";
import { isDayTrip } from "@/features/trips/utils/trip.ts";
import { tripCheer } from "@/features/trips/utils/trip-cheer.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { ConfirmButton } from "@/shared/components/ui/confirm-button.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { focusPageHeading } from "@/shared/utils/focus.ts";

/** A link can name its trip, so it never lands on another one that happens to be open. */
function useLinkedTrip() {
  const { store } = useTrips();
  const id = useSearchParams()[0].get("trip");
  useLayoutEffect(() => {
    if (id) store.open(id);
  }, [id, store]);
}

export function TripScreen() {
  useLinkedTrip();
  const { trip } = useTrip();
  const { state } = useTrips();
  const { account } = useRememberedAccount();
  const hasTrip = trip.stage === "own";
  const open = openSaved(state);
  return (
    <>
      <PageTitle
        title="Trip"
        action={
          <div className="flex flex-wrap gap-2">
            <ShareTrip key={openTripId(state)} />
            {hasTrip && <AddAnotherTrip />}
          </div>
        }
      >
        {hasTrip ? <TripCheer /> : "Your dates, group and bookings."}
      </PageTitle>
      {hasTrip && <SleepsToGo />}
      <PageBody>
        <Invitations />
        <LostTrip />
        <Clashes />
        {hasTrip && !open && account?.canCreateTrips && (
          <Section title="Save your trip?">
            <SaveOffer />
          </Section>
        )}
        {hasTrip ? (
          <OwnTrip key={openTripId(state)} />
        ) : (
          (state.invitations.length === 0 || account?.canCreateTrips) && <NoTrip />
        )}
      </PageBody>
    </>
  );
}

function TripCheer() {
  const { dates } = useTrip().trip.plan;
  const today = useToday();
  const notice = useSaveNotice();
  const cheer = dates && tripCheer(dates, today);
  return (
    <>
      {cheer && (
        <span className="flex items-start gap-2 font-semibold text-lg desk:text-2xl">
          <Sparkles aria-hidden="true" className="mt-0.5 shrink-0 text-sun" />
          {cheer}
        </span>
      )}
      <span role="status" className="block text-sm">
        {notice}
      </span>
    </>
  );
}

function NoTrip() {
  const { state } = useTrips();
  const { trip, dispatch } = useTrip();
  const navigate = useNavigate();
  const ask = () => navigate("/welcome", { viewTransition: true });
  if (trip.plan.dates)
    return (
      <Section title="You're part way through adding a trip">
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="primary" onClick={ask}>
            Carry on
          </Button>
          <ConfirmButton
            label="Don't add it"
            title="Stop adding this trip?"
            description="The dates and answers you've given so far are removed from this device. This can't be undone."
            confirmLabel="Remove it"
            onConfirm={() => {
              flushSync(() => dispatch({ type: "remove-trip" }));
              focusPageHeading();
            }}
          />
        </div>
      </Section>
    );
  if (everyTrip(state).length > 0)
    return (
      <Section title="Choose a trip">
        <TripList />
        <AddTrip />
      </Section>
    );
  return (
    <Section title="No trip yet">
      <p className="mb-3">
        Add your dates, who's going and what you've booked. It takes a few short questions, and you
        can skip any of them.
      </p>
      <div className="grid desk:flex">
        <Button variant="primary" onClick={ask}>
          <Plus aria-hidden="true" size={20} /> Add a trip
        </Button>
      </div>
    </Section>
  );
}

function OwnTrip() {
  const { dates } = useTrip().trip.plan;
  const isDay = isDayTrip({ dates });
  const [, setBookingDraft] = useBookingDraft();
  const { state, store } = useTrips();
  const open = openSaved(state);
  const remove = async () => {
    setBookingDraft(null);
    const isDeleted = await store.deleteOpen();
    if (isDeleted) focusPageHeading();
    return isDeleted;
  };
  return (
    <>
      <div className="grid items-start gap-4 desk:grid-cols-[1.25fr_1fr] desk:gap-6">
        <TripSummary datesReceived={open?.datesReceived} />
        <YourDays />
      </div>
      {dates && <TripWeather dates={dates} />}
      <OtherTrips />
      {open?.role !== "editor" && (
        <div className="-ml-3">
          <ConfirmButton
            label="Delete this trip"
            title="Delete this trip?"
            description={`Your ${isDay ? "date" : "dates"}, group, bookings, preferences and what you saved on ${isDay ? "that day" : "those days"} are removed from ${open ? "your account and all your devices" : "this device"}. This can't be undone.`}
            confirmLabel="Delete"
            workingLabel="Deleting…"
            problem="We couldn't delete it. Check your signal and try again."
            onConfirm={remove}
          />
        </div>
      )}
    </>
  );
}
