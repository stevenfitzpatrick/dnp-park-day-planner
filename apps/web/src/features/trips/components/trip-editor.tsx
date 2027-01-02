import { type ReactNode, useId } from "react";
import { useLocation } from "react-router";
import { Button } from "@/shared/components/ui/button.tsx";
import { focusOnMount } from "@/shared/utils/focus.ts";
import { useTrip } from "../state/trip-context.tsx";
import { isDayTrip } from "../utils/trip.ts";
import { ParkForEachDay, ParkTickets } from "./park-choice.tsx";
import { PartyFields } from "./party-fields.tsx";
import { ExtrasFields, HotelField } from "./stay-fields.tsx";
import { PreferenceFields } from "./trip-preferences.tsx";
import { VisitForm } from "./visit-form.tsx";

const parts = ["dates", "hotel", "people", "extras", "preferences"] as const;
type TripPart = (typeof parts)[number];

export function useLinkedPart(): TripPart | undefined {
  const { hash } = useLocation();
  return parts.find((part) => hash === `#${part}`);
}

export function TripEditor({
  datesReceived,
  startAt,
  onDone,
}: {
  datesReceived: number | undefined;
  startAt: TripPart | undefined;
  onDone: () => void;
}) {
  const { plan } = useTrip().trip;
  const formId = useId();
  const isDay = isDayTrip(plan);
  const done = (
    <Button type="submit" form={formId} variant="primary">
      Done
    </Button>
  );
  const part = (id: TripPart, title: string, fields: ReactNode) => (
    <section className="space-y-3">
      <h3
        ref={startAt === id ? focusOnMount : undefined}
        id={id}
        tabIndex={-1}
        className="scroll-mt-40 font-bold text-lg"
      >
        {title}
      </h3>
      {fields}
    </section>
  );
  return (
    <div className="divide-y divide-line px-card *:py-4 *:last:pb-card">
      <div className="flex items-center justify-between gap-3">
        <h2
          ref={startAt ? undefined : focusOnMount}
          tabIndex={-1}
          className="scroll-mt-40 font-bold text-title text-xl"
        >
          Edit your trip
        </h2>
        {done}
      </div>
      {part(
        "dates",
        isDay ? "Date" : "Dates",
        <VisitForm key={datesReceived} id={formId} onSubmitted={onDone} />,
      )}
      {!isDay && part("hotel", "Where you're staying", <HotelField />)}
      {part("people", "Who's going", <PartyFields />)}
      {part(
        "extras",
        isDay ? "Your parks" : "Tickets and extras",
        isDay ? (
          <ParkTickets />
        ) : (
          <>
            <ExtrasFields />
            <ParkForEachDay />
          </>
        ),
      )}
      {part("preferences", "Preferences", <PreferenceFields />)}
      <div className="grid desk:flex">{done}</div>
    </div>
  );
}
