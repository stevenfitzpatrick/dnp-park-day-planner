import { ConfirmButton } from "@/shared/components/ui/confirm-button.tsx";
import { useTrip } from "../state/trip-context.tsx";
import type { Booking } from "../utils/trip.ts";

export function RemoveBooking({
  booking: { id, title },
  onRemoved,
}: {
  booking: Booking;
  onRemoved: () => void;
}) {
  const { dispatch } = useTrip();
  return (
    <ConfirmButton
      label={
        <span>
          Remove <span className="sr-only">{title}</span>
        </span>
      }
      title="Remove this booking?"
      description={`This takes ${title} out of your plan here. It doesn't cancel the booking itself.`}
      confirmLabel="Remove"
      onConfirm={() => {
        dispatch({ type: "remove-booking", id });
        onRemoved();
      }}
    />
  );
}
