import { formatDay } from "@planner/planning-engine";
import { lazy, Suspense } from "react";
import { DidNotLoadHere } from "@/shared/components/did-not-load-here.tsx";
import { SheetOrDialog } from "@/shared/components/ui/dialog.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useAsksDay } from "./day-adding.tsx";

export const QuickAddList = lazy(() =>
  import("./quick-add-list.tsx").then(
    ({ QuickAddList }) => ({ default: QuickAddList }),
    () => ({ default: DidNotLoadHere }),
  ),
);

export function QuickAdd({
  day,
  open,
  onOpenChange,
}: {
  day: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isToday = day === useToday();
  const asksDay = useAsksDay() && isToday;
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
          : isToday
            ? "One tap adds a ride. Food and shows ask what time."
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
