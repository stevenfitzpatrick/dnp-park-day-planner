import { Fragment } from "react";
import type { Member } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { NumberField } from "../../ui/controls.tsx";

const TYPICAL_HEIGHT_CM = { adult: 170, child: 110 };

const groups: { kind: Member["kind"]; label: string; min: number }[] = [
  { kind: "adult", label: "Adults", min: 1 },
  { kind: "child", label: "Children", min: 0 },
];

export function PartyFields() {
  const { trip, dispatch } = useTrip();
  const { party } = trip.plan;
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
      <h3 className="mt-4 font-bold">Ages and heights, if you know them</h3>
      <p className="mb-2 text-muted text-sm">
        Some rides have a minimum height. Leave any you're not sure of blank, and we'll ask rather
        than guess.
      </p>
      {party.map((member) => (
        <Fragment key={member.id}>
          {member.kind === "child" && (
            <NumberField
              label={`${member.label} age`}
              unit="years"
              value={member.ageYears}
              min={0}
              max={17}
              onChange={(ageYears) => dispatch({ type: "set-age", memberId: member.id, ageYears })}
            />
          )}
          <NumberField
            label={`${member.label} height`}
            unit="cm"
            value={member.heightCm}
            min={50}
            max={220}
            startAt={TYPICAL_HEIGHT_CM[member.kind]}
            onChange={(heightCm) => dispatch({ type: "set-height", memberId: member.id, heightCm })}
          />
        </Fragment>
      ))}
    </>
  );
}
