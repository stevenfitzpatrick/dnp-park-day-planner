import { formatParisTime } from "@planner/planning-engine";
import { useState } from "react";
import { useTrip } from "../state/trip-context.tsx";
import { Button, NumberField, SwitchField, TimeField, ToggleList } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section, Stack } from "../ui/layout.tsx";

export function TripScreen() {
  const { trip, snapshot, dispatch } = useTrip();
  const { preferences } = trip;
  // Changing the key gives every field a fresh start, including any showing an error.
  const [resets, setResets] = useState(0);
  const setPreferences = (change: Partial<typeof preferences>) =>
    dispatch({ type: "set-preferences", change });
  return (
    <>
      <PageTitle title="Trip">
        These are made-up examples, saved only in this browser. Please don't enter real family
        details yet.
      </PageTitle>
      <PageBody>
        <div key={resets} className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
          <Stack>
            <Section title="Heights">
              <p className="mb-2 text-muted text-sm">
                Clear a height if you're not sure. We'll ask rather than guess.
              </p>
              {trip.party.map((member) => (
                <NumberField
                  key={member.id}
                  label={member.label}
                  unit="cm"
                  value={member.heightCm}
                  min={50}
                  max={220}
                  onChange={(heightCm) =>
                    dispatch({ type: "set-height", memberId: member.id, heightCm })
                  }
                />
              ))}
            </Section>

            <Section title="Bookings">
              {trip.commitments.map((booking) => (
                <TimeField
                  key={booking.id}
                  label={booking.title.charAt(0).toUpperCase() + booking.title.slice(1)}
                  value={formatParisTime(booking.startsAt)}
                  onChange={(time) => dispatch({ type: "set-booking-time", id: booking.id, time })}
                />
              ))}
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
          </Stack>
          <Stack>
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
        <Button
          onClick={() => {
            dispatch({ type: "reset" });
            setResets((n) => n + 1);
          }}
        >
          Reset to the sample trip
        </Button>
      </PageBody>{" "}
    </>
  );
}
