import { Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { useTrip } from "../state/trip-context.tsx";
import { Button, ConfirmButton, NumberField, SwitchField, ToggleList } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, Stack } from "../ui/layout.tsx";
import { useBookingDraft } from "./trip/booking-draft.tsx";
import { BookingsEditor } from "./trip/bookings-editor.tsx";
import { LookAhead } from "./trip/look-ahead.tsx";
import { PartyFields } from "./trip/party-fields.tsx";
import { StayFields } from "./trip/stay-fields.tsx";
import { TripWeather } from "./trip/trip-weather.tsx";
import { VisitForm } from "./trip/visit-form.tsx";

export function TripScreen() {
  const { trip } = useTrip();
  const hasTrip = trip.stage === "own";
  return (
    <>
      <PageTitle title="Trip">
        {hasTrip ? "Saved on this phone only." : "Your dates, group and bookings."}
      </PageTitle>
      <PageBody>{hasTrip ? <TripEditor /> : <NoTrip />}</PageBody>
    </>
  );
}

function NoTrip() {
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
          <Button onClick={() => dispatch({ type: "remove-trip" })}>Don't add it</Button>
        </div>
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

function TripEditor() {
  const { trip, snapshot, dispatch } = useTrip();
  const { preferences, dates } = trip.plan;
  const [, setBookingDraft] = useBookingDraft();
  const setPreferences = (next: Partial<typeof preferences>) =>
    dispatch({ type: "set-preferences", change: next });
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
        label="Delete this trip"
        title="Delete this trip?"
        description="Your dates, party, bookings and preferences are removed from this phone. This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          setBookingDraft(null);
          dispatch({ type: "remove-trip" });
        }}
      />
    </>
  );
}
