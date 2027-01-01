import type { ReactNode } from "react";
import { BookingDraftProvider } from "@/features/trips/state/booking-draft.tsx";
import { TripProvider } from "@/features/trips/state/trip-context.tsx";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <TripProvider>
      <BookingDraftProvider>{children}</BookingDraftProvider>
    </TripProvider>
  );
}
