import { User } from "lucide-react";
import { type Queue, waitLength } from "@/services/themeparks/queues.ts";
import { Badge } from "@/shared/components/ui/layout.tsx";

export const waitColours = {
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

export function SingleRiderWait({ minutes }: { minutes: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-accent/10 px-2 py-1 font-bold text-accent text-sm">
      <User aria-hidden="true" size={18} className="shrink-0" />
      <span className="phone:sr-only">Single rider</span>{" "}
      <span className="text-xl tabular-nums desk:text-2xl">{minutes}</span>{" "}
      <span className="phone:sr-only">min</span>
    </span>
  );
}
