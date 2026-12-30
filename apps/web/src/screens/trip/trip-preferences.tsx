import { useTrip } from "../../state/trip-context.tsx";
import { NumberField, SwitchField, ToggleList } from "../../ui/controls.tsx";
import { DoneButton, EditablePart } from "./editable-part.tsx";

export function TripPreferences() {
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-surface p-[16px] desk:p-[24px]">
      <EditablePart
        part="preferences"
        name="Preferences"
        Heading="h2"
        title="Preferences"
        form={(done) => (
          <>
            <PreferenceFields />
            <DoneButton onPress={done} />
          </>
        )}
      >
        <Chosen />
      </EditablePart>
    </section>
  );
}

function Chosen() {
  const { trip, snapshot } = useTrip();
  const { maxWaitMinutes, avoidThrills, avoidOutdoors, favouriteIds, excludedIds } =
    trip.plan.preferences;
  const namesOf = (ids: string[]) =>
    snapshot.activities
      .filter(({ id }) => ids.includes(id))
      .map(({ name }) => name)
      .join(", ");
  const [favourites, excluded] = [namesOf(favouriteIds), namesOf(excludedIds)];
  return (
    <ul className="space-y-1">
      <li>Queues up to {maxWaitMinutes} minutes</li>
      {avoidThrills && <li>No thrill rides</li>}
      {avoidOutdoors && <li>No outdoor rides</li>}
      <li>{favourites ? `Favourites: ${favourites}` : "No favourites chosen"}</li>
      {excluded && <li>Never suggest: {excluded}</li>}
    </ul>
  );
}

function PreferenceFields() {
  const { trip, snapshot, dispatch } = useTrip();
  const { preferences } = trip.plan;
  const setPreferences = (change: Partial<typeof preferences>) =>
    dispatch({ type: "set-preferences", change });
  return (
    <>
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
      <h3 className="pt-2 font-bold">Favourites</h3>
      <ToggleList
        label="Favourites"
        options={snapshot.activities}
        selected={preferences.favouriteIds}
        onChange={(favouriteIds) => setPreferences({ favouriteIds })}
      />
      <h3 className="pt-2 font-bold">Never suggest</h3>
      <ToggleList
        label="Never suggest"
        options={snapshot.activities}
        selected={preferences.excludedIds}
        onChange={(excludedIds) => setPreferences({ excludedIds })}
      />
    </>
  );
}
