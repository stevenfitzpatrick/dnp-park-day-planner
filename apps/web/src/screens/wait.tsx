import { type Queue, waitLength } from "../state/queues.ts";
import { Badge } from "../ui/layout.tsx";

const waitColours = {
  short: "bg-good-soft text-good",
  medium: "bg-warn-soft text-warn",
  long: "bg-bad-soft text-bad",
};

export function Wait({ minutes }: { minutes: Queue["waitMinutes"] }) {
  if (minutes === null) return <Badge tone="neutral">Open, wait unknown</Badge>;
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-xl px-3 py-1 font-bold text-sm ${waitColours[waitLength(minutes)]}`}
    >
      {minutes === 0 ? (
        <span className="text-lg">No queue</span>
      ) : (
        <>
          <span className="text-2xl tabular-nums">{minutes}</span> min
        </>
      )}
    </span>
  );
}
