import { useState } from "react";
import { useTrip } from "../state/trip-context.tsx";
import { Button, ConfirmButton, NumberField, SwitchField, ToggleList } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, Stack } from "../ui/layout.tsx";
import { BookingsEditor } from "./trip/bookings-editor.tsx";
import { PartyFields } from "./trip/party-fields.tsx";
import { StayFields } from "./trip/stay-fields.tsx";
import { VisitForm } from "./trip/visit-form.tsx";

export function TripScreen() {
  const { trip, snapshot, dispatch } = useTrip();
  const { preferences } = trip.plan;
  const isOwnTrip = trip.stage === "own";
  const [visitSaves, setVisitSaves] = useState(0);
  // Changing the key gives every field a fresh start, including any showing an error.
  const [resets, setResets] = useState(0);
  const setPreferences = (change: Partial<typeof preferences>) =>
    dispatch({ type: "set-preferences", change });
  return (
    <>
      <PageTitle title="Trip">Saved only in this browser, and never sent anywhere.</PageTitle>
      <PageBody>
        {!isOwnTrip && (
          <Section title="Planning a real trip?">
            <p className="mb-3">
              This is a made-up trip. Answer a few quick questions to use your own.
            </p>
            <Button variant="primary" onClick={() => dispatch({ type: "start-setup" })}>
              Set up your trip
            </Button>
          </Section>
        )}
        <div key={resets} className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
          <Stack>
            {isOwnTrip && (
              <Section title="Dates">
                <VisitForm key={visitSaves} onSaved={() => setVisitSaves((n) => n + 1)}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit">Save dates</Button>
                    <p role="status" className="text-good">
                      {visitSaves > 0 && "Saved"}
                    </p>
                  </div>
                </VisitForm>
              </Section>
            )}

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
        {isOwnTrip ? (
          <ConfirmButton
            label="Delete this trip"
            title="Delete this trip?"
            description="Your dates, party, bookings and preferences are removed from this browser. This can't be undone."
            confirmLabel="Delete"
            onConfirm={() => dispatch({ type: "start-setup" })}
          />
        ) : (
          <Button
            onClick={() => {
              dispatch({ type: "reset" });
              setResets((n) => n + 1);
            }}
          >
            Reset to the sample trip
          </Button>
        )}
      </PageBody>{" "}
    </>
  );
}
