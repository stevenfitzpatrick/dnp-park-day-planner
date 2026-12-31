import { formatDay } from "@planner/planning-engine";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTrip } from "../../state/trip-context.tsx";
import { notify, Panel, WholeRowButton } from "../../ui/controls.tsx";
import type { BookingDraft } from "./booking-draft.tsx";
import { BookingForm, NewBookingChoice } from "./bookings-editor.tsx";

export function AddToDay({ day }: { day: string }) {
  const { dispatch } = useTrip();
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const title = `Add to ${formatDay(day)}`;
  return (
    <>
      <WholeRowButton
        label={title}
        onPress={() => {
          setDraft(null);
          setOpen(true);
        }}
      >
        <Plus aria-hidden="true" size={16} /> Add
      </WholeRowButton>
      <Panel title={title} open={isOpen} onOpenChange={setOpen}>
        {draft ? (
          <BookingForm
            draft={draft}
            setDraft={setDraft}
            takesFocus
            asksDay={false}
            onCancel={() => setOpen(false)}
            onSave={(booking) => {
              dispatch({ type: "save-booking", booking });
              notify("success", `Added to ${formatDay(day)}`, booking.title);
              setOpen(false);
            }}
          />
        ) : (
          <NewBookingChoice day={day} onChoose={setDraft} />
        )}
      </Panel>
    </>
  );
}
