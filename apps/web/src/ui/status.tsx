import type { Condition } from "@planner/planning-engine";
import { Badge } from "./layout.tsx";

const statuses = {
  open: { tone: "good", label: "Open" },
  closed: { tone: "bad", label: "Closed today" },
  down: { tone: "warn", label: "Temporarily down" },
  unknown: { tone: "neutral", label: "Status unknown" },
} as const;

export function StatusBadge({ status }: { status: Condition["status"] }) {
  return <Badge tone={statuses[status].tone}>{statuses[status].label}</Badge>;
}
