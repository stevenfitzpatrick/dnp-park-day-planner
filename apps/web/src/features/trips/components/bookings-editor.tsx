import { formatDay, formatParisTime, parisDate } from "@planner/planning-engine";
import { type ReactNode, useState } from "react";
import { Button } from "@/shared/components/ui/button.tsx";
import { Badge } from "@/shared/components/ui/layout.tsx";
import { focusOnMount } from "@/shared/utils/focus.ts";
import { type BookingDraft, useBookingDraft } from "../state/booking-draft.tsx";
import { useTrip } from "../state/trip-context.tsx";
import { toDraft } from "../utils/booking-draft.ts";
import { bookingPartySize, newBookingDay, outsideTripWords } from "../utils/trip.ts";
import { BookingForm, placeName } from "./booking-form.tsx";
import { NewBookingChoice } from "./new-booking-choice.tsx";
import { RemoveBooking } from "./remove-booking.tsx";

export function BookingsEditor({ children }: { children?: ReactNode }) {
  const { trip, snapshot, dispatch } = useTrip();
  const { bookings, dates } = trip.plan;
  const [draft, setDraft] = useBookingDraft();
  const [justOpened, setJustOpened] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const finish = (message: string) => {
    setDraft(null);
    setJustOpened(false);
    setAnnouncement(message);
  };

  const open = (next: BookingDraft) => {
    setJustOpened(true);
    setDraft(next);
  };

  if (draft)
    return (
      <BookingForm
        draft={draft}
        setDraft={setDraft}
        takesFocus={justOpened}
        onCancel={() => finish("Booking not changed.")}
        onSave={(booking) => {
          dispatch({ type: "save-booking", booking });
          finish(`Saved ${booking.title}.`);
        }}
      />
    );

  const outsideDates = (day: string) => dates !== null && (day < dates.first || day > dates.last);
  return (
    <>
      <p
        ref={announcement ? focusOnMount : undefined}
        key={announcement}
        tabIndex={-1}
        className="mb-2 text-muted text-sm"
      >
        {announcement || (bookings.length === 0 && "Nothing booked yet.")}
      </p>
      <ul>
        {bookings.map((booking) => {
          const day = parisDate(booking.startsAt);
          const partySize = bookingPartySize(trip.plan, booking);
          const spoken = <span className="sr-only">{booking.title}</span>;
          return (
            <li key={booking.id} className="border-line border-t py-2 first:border-t-0">
              <p className="wrap-anywhere font-semibold first-letter:uppercase">{booking.title}</p>
              <p className="text-muted text-sm">
                {formatDay(day)}, {formatParisTime(booking.startsAt)},{" "}
                {placeName(snapshot, booking.areaId)}
                {partySize !== null && `, for ${partySize}`}
              </p>
              {outsideDates(day) && <Badge tone="warn">{outsideTripWords(trip.plan)}</Badge>}
              <div className="-mx-3 flex flex-wrap">
                <Button variant="quiet" onClick={() => open(toDraft(booking))}>
                  <span>Change {spoken}</span>
                </Button>
                <RemoveBooking
                  booking={booking}
                  onRemoved={() => setAnnouncement(`Removed ${booking.title}.`)}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <NewBookingChoice day={newBookingDay(trip)} onChoose={open} />
      {children}
    </>
  );
}
