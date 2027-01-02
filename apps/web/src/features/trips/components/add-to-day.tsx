import { formatDay } from "@planner/planning-engine";
import { Plus } from "lucide-react";
import { Suspense, useState } from "react";
import { QuickAddList } from "@/features/day-plan/components/quick-add.tsx";
import { BookingForm } from "@/features/trips/components/booking-form.tsx";
import { NewBookingChoice } from "@/features/trips/components/new-booking-choice.tsx";
import { Button, WholeRowButton } from "@/shared/components/ui/button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { notify } from "@/shared/components/ui/notices.tsx";
import type { BookingDraft } from "../state/booking-draft.tsx";
import { useTrip } from "../state/trip-context.tsx";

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
        <Plus aria-hidden="true" size={22} />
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
              <QuickAddList isIdea day={day} onAdded={() => setOpen(false)} />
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
