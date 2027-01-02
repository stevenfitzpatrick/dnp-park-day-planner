import { createContext, type ReactNode, useContext, useState } from "react";
import type { Booking } from "../utils/trip.ts";

export type BookingDraft = Omit<Booking, "id" | "startsAt"> & {
  id: string | null;
  day: string;
  startedOnDay: string;
  time: string;
  choice: string;
};

type HeldState = [BookingDraft | null, (draft: BookingDraft | null) => void];

const BookingDraftContext = createContext<HeldState | null>(null);

export function BookingDraftProvider({ children }: { children: ReactNode }) {
  const [held, setHeld] = useState<BookingDraft | null>(null);
  return <BookingDraftContext value={[held, setHeld]}>{children}</BookingDraftContext>;
}

export function useBookingDraft(): HeldState {
  const context = useContext(BookingDraftContext);
  if (!context) throw new Error("useBookingDraft must be used inside BookingDraftProvider");
  return context;
}
