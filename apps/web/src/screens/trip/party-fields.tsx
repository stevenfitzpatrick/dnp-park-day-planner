import type { Member } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { NumberField } from "../../ui/date-and-number-fields.tsx";

const TYPICAL_CHILD_HEIGHT_CM = 110;

const groups: { kind: Member["kind"]; label: string; min: number }[] = [
  { kind: "adult", label: "Adults", min: 1 },
  { kind: "child", label: "Children", min: 0 },
];

export function PartyFields() {
  const { trip, dispatch } = useTrip();
  const { party } = trip.plan;
  const children = party.filter((m) => m.kind === "child");
  return (
    <>
      {groups.map(({ kind, label, min }) => (
        <NumberField
          key={kind}
          label={label}
          value={party.filter((m) => m.kind === kind).length}
          min={min}
          max={10}
          onChange={(count) => {
            if (count !== null) dispatch({ type: "set-party-size", kind, count });
          }}
        />
      ))}
      {children.length > 0 && (
        <>
          <h3 className="mt-4 font-bold">Children's ages and heights, if you know them</h3>
          <p className="mb-2 text-muted text-sm">
            Some rides have a minimum height. Leave any you're not sure of blank, and we'll ask
            rather than guess.
          </p>
          <div className="divide-y divide-line">
            {children.map((child) => (
              <div key={child.id} className="py-2 first:pt-0 last:pb-0">
                <NumberField
                  label={`${child.label} age`}
                  unit="years"
                  value={child.ageYears}
                  min={0}
                  max={17}
                  onChange={(ageYears) =>
                    dispatch({ type: "set-age", memberId: child.id, ageYears })
                  }
                />
                <NumberField
                  label={`${child.label} height`}
                  unit="cm"
                  value={child.heightCm}
                  min={50}
                  max={220}
                  startAt={TYPICAL_CHILD_HEIGHT_CM}
                  onChange={(heightCm) =>
                    dispatch({ type: "set-height", memberId: child.id, heightCm })
                  }
                />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
