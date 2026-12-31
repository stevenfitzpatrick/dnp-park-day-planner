import { formatParisTime } from "@planner/planning-engine";
import { Check, RefreshCw } from "lucide-react";
import type { RideIdea } from "../state/ride-idea.ts";
import { Button } from "../ui/controls.tsx";
import { RideDetails } from "./ride-details.tsx";
import { Wait } from "./wait.tsx";

export function RideIdeaCard({
  idea: { ride, parkName, body, checkedAt, passOverNext },
  onBeenOnIt,
  onShowAnother,
}: {
  idea: RideIdea;
  onBeenOnIt: () => void;
  onShowAnother: (passOver: string[]) => void;
}) {
  return (
    <>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 desk:justify-start">
          <p className="font-semibold">{parkName}</p>
          <Wait minutes={ride.waitMinutes} />
        </div>
        <p>{body}</p>
        <RideDetails key={ride.id} ride={ride} />
        <p className="text-muted text-sm">
          Picked from the live queues. Checked at{" "}
          <span className="tabular-nums">{formatParisTime(checkedAt)}</span>.
        </p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(max(7.5rem,40%),1fr))] content-center gap-2">
        <Button variant="primary" onClick={onBeenOnIt}>
          <Check aria-hidden="true" size={20} /> Been on it
        </Button>
        {passOverNext && (
          <Button onClick={() => onShowAnother(passOverNext)}>
            <RefreshCw aria-hidden="true" size={20} /> Show another
          </Button>
        )}
      </div>
    </>
  );
}
