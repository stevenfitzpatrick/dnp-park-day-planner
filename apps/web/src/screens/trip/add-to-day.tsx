import { formatDay } from "@planner/planning-engine";
import { Plus } from "lucide-react";
import { Suspense, useState } from "react";
import { useTrip } from "../../state/trip-context.tsx";
import { Button, notify, Panel, WholeRowButton } from "../../ui/controls.tsx";
import { QuickAddList } from "../quick-add.tsx";
import type { BookingDraft } from "./booking-draft.tsx";
import { BookingForm, NewBookingChoice } from "./bookings-editor.tsx";

export function AddToDay({ day }: { day: string }) {
  const { dispatch } = useTrip();
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [isPlanning, setPlanning] = useState(false);
  const title = `Add to ${formatDay(day)}`;
  return (
    <>
      <WholeRowButton
        label={title}
        onPress={() => {
          setDraft(null);
          setPlanning(false);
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
        ) : isPlanning ? (
          <div className="-mx-card flex h-[min(34rem,70dvh)] flex-col">
            <Suspense>
              <QuickAddList day={day} onAdded={() => setOpen(false)} />
            </Suspense>
          </div>
        ) : (
          <div className="space-y-4">
            <NewBookingChoice day={day} onChoose={setDraft} />
            <div>
              <p className="mb-2 font-medium">Not booked, just an idea</p>
              <Button onClick={() => setPlanning(true)}>
                <Plus aria-hidden="true" size={18} /> Ride, show or restaurant
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
