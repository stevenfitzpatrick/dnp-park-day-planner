import { Plus } from "lucide-react";
import { Button } from "@/shared/components/ui/button.tsx";
import type { BookingDraft } from "../state/booking-draft.tsx";
import { useTrip } from "../state/trip-context.tsx";
import { kindOrder, kinds, newDraft } from "../utils/booking-draft.ts";

export function NewBookingChoice({
  day,
  onChoose,
}: {
  day: string;
  onChoose: (draft: BookingDraft) => void;
}) {
  const { party } = useTrip().trip.plan;
  return (
    <fieldset>
      <legend className="mb-2 font-medium">Add a booking</legend>
      <div className="flex flex-wrap gap-2">
        {kindOrder.map((kind) => (
          <Button key={kind} onClick={() => onChoose(newDraft(kind, day, party.length))}>
            <Plus aria-hidden="true" size={18} /> {kinds[kind].add}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
