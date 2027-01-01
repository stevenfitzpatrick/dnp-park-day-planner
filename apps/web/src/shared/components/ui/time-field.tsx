import { FieldLegend, FieldSet } from "@ui-sdk/react/field";
import { useId, useState } from "react";
import { fieldLabel, type InputProps } from "./field.tsx";
import { SelectBox } from "./select.tsx";

const twoDigits = (n: number) => String(n).padStart(2, "0");
const FIRST_HOUR = 6;
const NO_TIME = "none";
const inGroup = (group: string) => (id: string) => ({ id, name: id, group });
const hours = Array.from({ length: 24 }, (_, i) => twoDigits((FIRST_HOUR + i) % 24)).map(
  inGroup("Hour"),
);
const fiveMinutes = Array.from({ length: 12 }, (_, i) => twoDigits(i * 5));

export function TimeField({
  label,
  value,
  error,
  optional = false,
  onChange,
}: InputProps & { optional?: boolean }) {
  const errorId = useId();
  const [hour = "", savedMinute] = value ? value.split(":") : [];
  const [waitingMinute, setWaitingMinute] = useState("");
  const minute = savedMinute ?? waitingMinute;
  const minutes = [...new Set([...fiveMinutes, ...(minute ? [minute] : [])])].toSorted();
  return (
    <FieldSet
      {...(error !== undefined && { "data-invalid": "" })}
      className="group/field flex min-h-12 flex-wrap items-center justify-between gap-x-2"
    >
      <FieldLegend render={<div />} className={`${fieldLabel} flex-1 basis-20`}>
        {label}
      </FieldLegend>
      <div className="flex items-center gap-1.5">
        <SelectBox
          keepsWidth
          label="Hour"
          placeholder="––"
          value={hour}
          options={[
            ...(optional && hour ? [{ id: NO_TIME, name: "No time", group: "Hour" }] : []),
            ...hours,
          ]}
          describedBy={error === undefined ? undefined : errorId}
          onChange={(next) => {
            setWaitingMinute("");
            onChange(next === NO_TIME ? "" : `${next}:${minute || "00"}`);
          }}
        />
        <span aria-hidden="true">:</span>
        <SelectBox
          keepsWidth
          label="Minutes"
          placeholder="––"
          value={minute}
          options={minutes.map(inGroup("Minutes"))}
          onChange={(next) => (hour ? onChange(`${hour}:${next}`) : setWaitingMinute(next))}
        />
      </div>
      {error !== undefined && (
        <p id={errorId} className="w-full py-1 text-bad text-sm">
          {error}
        </p>
      )}
    </FieldSet>
  );
}
