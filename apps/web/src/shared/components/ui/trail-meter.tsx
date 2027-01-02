import { Meter, MeterLabel, MeterTrack } from "@ui-sdk/react/meter";
import { Sparkle } from "lucide-react";

export function TrailMeter({
  label,
  aside,
  step,
  steps,
}: {
  label: string;
  aside: string;
  step: number;
  steps: number;
}) {
  return (
    <Meter
      value={step}
      max={steps}
      getValueLabel={() => `${label}, ${aside}`}
      className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-2.5"
    >
      <MeterLabel className="font-bold">{label}</MeterLabel>
      <span aria-hidden="true" className="text-muted">
        {aside}
      </span>
      <MeterTrack className="col-span-2 flex gap-1.5">
        {Array.from({ length: steps }, (_, index) => index + 1).map((number) => (
          <span
            key={number}
            className={`relative h-1.5 flex-1 rounded-full ${number <= step ? "bg-linear-to-r from-accent to-accent-end" : "bg-line"}`}
          >
            {number === step && (
              <Sparkle
                aria-hidden="true"
                size={18}
                className="-top-1.5 -right-2 absolute fill-sunset-end text-sunset-end"
              />
            )}
          </span>
        ))}
      </MeterTrack>
    </Meter>
  );
}
