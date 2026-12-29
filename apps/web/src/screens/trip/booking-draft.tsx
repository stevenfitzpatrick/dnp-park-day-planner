import { createContext, type ReactNode, useContext, useState } from "react";
import type { Booking } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";

export type BookingDraft = Omit<Booking, "id" | "startsAt"> & {
  id: string | null;
  day: string;
  startedOnDay: string;
  time: string;
  choice: string;
};

type Held = { stage: string; draft: BookingDraft } | null;
type HeldState = [Held, (next: Held) => void];

const BookingDraftContext = createContext<HeldState | null>(null);

export function BookingDraftProvider({ children }: { children: ReactNode }) {
  const [held, setHeld] = useState<Held>(null);
  return <BookingDraftContext value={[held, setHeld]}>{children}</BookingDraftContext>;
}

export function useBookingDraft(): [BookingDraft | null, (draft: BookingDraft | null) => void] {
  const context = useContext(BookingDraftContext);
  if (!context) throw new Error("useBookingDraft must be used inside BookingDraftProvider");
  const { stage } = useTrip().trip;
  const [held, setHeld] = context;
  return [held?.stage === stage ? held.draft : null, (draft) => setHeld(draft && { stage, draft })];
}
