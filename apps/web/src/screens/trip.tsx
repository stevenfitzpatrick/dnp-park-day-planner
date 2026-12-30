import { Navigate } from "react-router";
import { removeOpenTrip } from "../prototype/account.ts";
import { useAccount } from "../prototype/account-context.tsx";
import { BackToTrips, TripsPage, TripTop, UnderTitle, WhoCanOpen } from "../prototype/designs.tsx";
import { NoTrip, tripName, useStatusWords } from "../prototype/parts.tsx";
import { useTrip } from "../state/trip-context.tsx";
import { ConfirmButton, NumberField, SwitchField, ToggleList } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, Stack } from "../ui/layout.tsx";
import { useBookingDraft } from "./trip/booking-draft.tsx";
import { BookingsEditor } from "./trip/bookings-editor.tsx";
import { LookAhead } from "./trip/look-ahead.tsx";
import { PartyFields } from "./trip/party-fields.tsx";
import { StayFields } from "./trip/stay-fields.tsx";
import { TripWeather } from "./trip/trip-weather.tsx";
import { VisitForm } from "./trip/visit-form.tsx";

export function TripScreen({ details = false }: { details?: boolean }) {
  const { trip } = useTrip();
  const { store, person } = useAccount();
  const words = useStatusWords();
  const hasTrip = trip.stage === "own";
  const listsTrips = store.design === "4";
  if (details && (!listsTrips || !hasTrip)) return <Navigate to="/trip" replace />;
  if (listsTrips && !details)
    return (
      <>
        <PageTitle title="My trips">
          {person ? "Open a trip, or add another." : "Add a trip, or sign in to see yours."}
        </PageTitle>
        <PageBody>
          <TripsPage empty={<NoTrip />} />
        </PageBody>
      </>
    );
  return (
    <>
      <PageTitle
        title={details ? tripName(trip) : "Trip"}
        above={details && <BackToTrips />}
        below={<UnderTitle />}
      >
        {words}
      </PageTitle>
      <PageBody>
        <TripTop key={store.openId} />
        {hasTrip ? <TripEditor key={`${person}-${store.openId}`} /> : <NoTrip />}
      </PageBody>
    </>
  );
}

function TripEditor() {
  const { trip, snapshot, dispatch } = useTrip();
  const { openTrip, person, change } = useAccount();
  const { preferences, dates } = trip.plan;
  const [, setBookingDraft] = useBookingDraft();
  const setPreferences = (next: Partial<typeof preferences>) =>
    dispatch({ type: "set-preferences", change: next });
  const isGuest = openTrip !== undefined && openTrip.owner !== person;
  return (
    <>
      {dates && <TripWeather dates={dates} />}
      <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
        <Stack>
          <Section title="Dates">
            <VisitForm />
          </Section>

          <Section title="Bookings">
            <BookingsEditor />
          </Section>

          <Section title="Who's going">
            <PartyFields />
            <WhoCanOpen />
          </Section>
        </Stack>
        <Stack>
          <Section title="Hotel and tickets">
            <StayFields />
          </Section>

          <Section title="Preferences">
            <NumberField
              label="Longest queue"
              unit="min"
              value={preferences.maxWaitMinutes}
              min={0}
              max={180}
              step={5}
              onChange={(maxWaitMinutes) => {
                if (maxWaitMinutes !== null) setPreferences({ maxWaitMinutes });
              }}
            />
            <SwitchField
              label="Avoid thrill rides"
              checked={preferences.avoidThrills}
              onChange={(avoidThrills) => setPreferences({ avoidThrills })}
            />
            <SwitchField
              label="Avoid outdoor rides"
              checked={preferences.avoidOutdoors}
              onChange={(avoidOutdoors) => setPreferences({ avoidOutdoors })}
            />
          </Section>

          <Section title="Favourites">
            <ToggleList
              label="Favourites"
              options={snapshot.activities}
              selected={preferences.favouriteIds}
              onChange={(favouriteIds) => setPreferences({ favouriteIds })}
            />
          </Section>

          <Section title="Never suggest">
            <ToggleList
              label="Never suggest"
              options={snapshot.activities}
              selected={preferences.excludedIds}
              onChange={(excludedIds) => setPreferences({ excludedIds })}
            />
          </Section>
        </Stack>
      </div>
      {dates && <LookAhead dates={dates} />}
      <ConfirmButton
        label={isGuest ? "Leave this trip" : "Delete this trip"}
        title={isGuest ? "Leave this trip?" : "Delete this trip?"}
        description={
          isGuest
            ? "It goes from your phones. Everyone else keeps it."
            : openTrip
              ? "It goes for everyone it's shared with. This can't be undone."
              : "Your dates, party, bookings and preferences are removed from this phone. This can't be undone."
        }
        confirmLabel={isGuest ? "Leave" : "Delete"}
        onConfirm={() => {
          setBookingDraft(null);
          change(removeOpenTrip);
        }}
      />
    </>
  );
}
