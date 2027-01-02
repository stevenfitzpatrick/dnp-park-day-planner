import { formatParisTime } from "@planner/planning-engine";
import { type LucideIcon, Sparkles, Ticket, Users, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { BookingForm } from "@/features/trips/components/booking-form.tsx";
import { RemoveBooking } from "@/features/trips/components/remove-booking.tsx";
import { toDraft } from "@/features/trips/utils/booking-draft.ts";
import { RowButton } from "@/shared/components/ui/button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { notify } from "@/shared/components/ui/notices.tsx";
import { useTrip } from "../state/trip-context.tsx";
import { type Booking, bookingPartySize } from "../utils/trip.ts";

const kindIcons: Record<Booking["kind"], LucideIcon> = {
  meal: UtensilsCrossed,
  "character-meal": UtensilsCrossed,
  show: ShowIcon,
  fireworks: Sparkles,
  "character-meet": Users,
  "premier-access": Ticket,
};

export function BookingRow({ booking }: { booking: Booking }) {
  const { trip, snapshot } = useTrip();
  const [isOpen, setOpen] = useState(false);
  const Icon = kindIcons[booking.kind];
  const area = snapshot.areas.find(({ id }) => id === booking.areaId)?.name;
  const partySize = bookingPartySize(trip.plan, booking);
  const people = partySize === null ? null : `for ${partySize}`;
  return (
    <>
      <RowButton onPress={() => setOpen(true)} className="flex items-center gap-4 py-2.5">
        <span className="grid size-[40px] shrink-0 place-items-center rounded-full bg-paper text-accent">
          <Icon aria-hidden="true" size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
          <span className="min-w-0 flex-1 basis-24">
            <span className="wrap-anywhere block font-semibold first-letter:uppercase">
              {booking.title}
            </span>{" "}
            <span className="block text-muted text-sm">
              {[area, people].filter(Boolean).join(", ")}
            </span>
          </span>{" "}
          <strong className="tabular-nums">{formatParisTime(booking.startsAt)}</strong>
        </span>
        <span className="sr-only">Change</span>
      </RowButton>
      <Panel title={booking.title} open={isOpen} onOpenChange={setOpen}>
        <ChangeBooking booking={booking} onDone={() => setOpen(false)} />
      </Panel>
    </>
  );
}

function ChangeBooking({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  const { dispatch } = useTrip();
  const [draft, setDraft] = useState(() => toDraft(booking));
  return (
    <div className="space-y-1">
      <BookingForm
        draft={draft}
        setDraft={setDraft}
        takesFocus={false}
        onCancel={onDone}
        onSave={(changed) => {
          onDone();
          dispatch({ type: "save-booking", booking: changed });
          notify("success", changed.title, "Booking changed");
        }}
      />
      <div className="-ml-3">
        <RemoveBooking
          booking={booking}
          onRemoved={() => {
            document.getElementById("bookings")?.focus({ preventScroll: true });
            notify("success", booking.title, "Taken out of your trip");
          }}
        />
      </div>
    </div>
  );
}
