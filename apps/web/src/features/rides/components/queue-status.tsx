import { formatParisTime } from "@planner/planning-engine";
import type { RefreshOutcome } from "@/services/live-store.ts";
import type { Night } from "@/services/themeparks/overnight.ts";

const refreshOutcomes: Record<RefreshOutcome, string> = {
  updated: "Queue times updated.",
  "already-recent": "Already up to date. We check again every 5 minutes.",
  failed: "We couldn't refresh the queues. Please try again.",
};

export const describeOutcome = (outcome: RefreshOutcome, atNight: boolean) =>
  atNight && outcome === "already-recent" ? "Already up to date." : refreshOutcomes[outcome];

export function ClosedForTheNight({
  night: { checksResumeAt },
  checkedAt,
}: {
  night: Night;
  checkedAt: number;
}) {
  return (
    <div className="space-y-2">
      <p className="font-semibold">The parks are closed.</p>
      <p className="text-muted text-sm">
        {checksResumeAt
          ? `Live queue times start again at ${formatParisTime(checksResumeAt)}.`
          : "Live queue times start again before the parks open."}{" "}
        Checked at {formatParisTime(new Date(checkedAt).toISOString())}.
      </p>
    </div>
  );
}
