import { formatDay } from "@planner/planning-engine";
import { lazy, Suspense } from "react";
import { useToday } from "../state/clock.ts";
import { useLook } from "../try-agent/settings.ts";
import { SheetOrDialog } from "../ui/controls.tsx";
import { useQuestion } from "./day-adding.tsx";
import { DidNotLoadHere } from "./later.tsx";

export const QuickAddList = lazy(() =>
  import("./quick-add-list.tsx").then(
    ({ QuickAddList }) => ({ default: QuickAddList }),
    () => ({ default: DidNotLoadHere }),
  ),
);

const AddOrAsk = lazy(async () => ({
  default: (await import("../try-agent/add-or-ask.tsx")).AddOrAsk,
}));

type QuickAddProps = { day: string; open: boolean; onOpenChange: (open: boolean) => void };

export function QuickAdd(props: QuickAddProps) {
  const look = useLook();
  return look === "2" ? (
    <Suspense>
      <AddOrAsk {...props} />
    </Suspense>
  ) : (
    <PlainQuickAdd {...props} />
  );
}

function PlainQuickAdd({ day, open, onOpenChange }: QuickAddProps) {
  const isToday = day === useToday();
  const asksDay = useQuestion() === "which-day" && isToday;
  const title = asksDay
    ? "Add to your trip"
    : isToday
      ? "What have you just done?"
      : `Add to ${formatDay(day)}`;
  return (
    <SheetOrDialog
      title={title}
      intro={
        asksDay
          ? "Pick something, then the day."
          : "One tap adds it. Shows go in at their start time."
      }
      open={open}
      onOpenChange={onOpenChange}
    >
      <Suspense>
        <QuickAddList day={day} onAdded={() => onOpenChange(false)} />
      </Suspense>
    </SheetOrDialog>
  );
}
