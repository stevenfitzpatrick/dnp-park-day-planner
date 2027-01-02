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

type Step = { name: "choosing" } | { name: "booking"; draft: BookingDraft } | { name: "idea" };

const CHOOSING: Step = { name: "choosing" };

export function AddToDay({ day }: { day: string }) {
  const { dispatch } = useTrip();
  const [isOpen, setOpen] = useState(false);
  const [step, setStep] = useState(CHOOSING);
  const book = (draft: BookingDraft | null) =>
    setStep(draft ? { name: "booking", draft } : CHOOSING);
  const title = `Add to ${formatDay(day)}`;
  return (
    <>
      <WholeRowButton
        label={title}
        onPress={() => {
          setStep(CHOOSING);
          setOpen(true);
        }}
      >
        <Plus aria-hidden="true" size={22} />
      </WholeRowButton>
      <Panel title={title} open={isOpen} onOpenChange={setOpen}>
        {step.name === "booking" && (
          <BookingForm
            draft={step.draft}
            setDraft={book}
            takesFocus
            asksDay={false}
            onCancel={() => setOpen(false)}
            onSave={(booking) => {
              dispatch({ type: "save-booking", booking });
              notify("success", `Added to ${formatDay(day)}`, booking.title);
              setOpen(false);
            }}
          />
        )}
        {step.name === "idea" && (
          <div className="-mx-card flex h-[min(34rem,70dvh)] flex-col">
            <Suspense>
              <QuickAddList day={day} onAdded={() => setOpen(false)} />
            </Suspense>
          </div>
        )}
        {step.name === "choosing" && (
          <div className="space-y-4">
            <NewBookingChoice day={day} onChoose={book} />
            <div>
              <p className="mb-2 font-medium">Not booked, just an idea</p>
              <Button onClick={() => setStep({ name: "idea" })}>
                <Plus aria-hidden="true" size={18} /> Ride, show or restaurant
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
