import { NumberField } from "@/shared/components/ui/number-field.tsx";
import { SwitchField } from "@/shared/components/ui/switch-field.tsx";
import { ToggleList } from "@/shared/components/ui/toggle.tsx";
import { useTrip } from "../state/trip-context.tsx";

export function ChosenPreferences() {
  const { trip, snapshot } = useTrip();
  const { maxWaitMinutes, avoidThrills, avoidOutdoors, excludedIds } = trip.plan.preferences;
  const excluded = snapshot.activities
    .filter(({ id }) => excludedIds.includes(id))
    .map(({ name }) => name)
    .join(", ");
  return (
    <ul className="space-y-1">
      <li>Queues up to {maxWaitMinutes} minutes</li>
      {avoidThrills && <li>No thrill rides</li>}
      {avoidOutdoors && <li>No outdoor rides</li>}
      {excluded && <li>Never suggest: {excluded}</li>}
    </ul>
  );
}

export function PreferenceFields() {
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
      <h4 className="pt-2 font-medium">Never suggest</h4>
      <ToggleList
        label="Never suggest"
        options={snapshot.activities}
        selected={preferences.excludedIds}
        onChange={(excludedIds) => setPreferences({ excludedIds })}
      />
    </>
  );
}
