import { useState } from "react";
import { useNavigate } from "react-router";
import { tripName } from "@/features/trips/components/trips.tsx";
import { useBookingDraft } from "@/features/trips/state/booking-draft.tsx";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import type { Invitation } from "@/features/trips/state/trip-library.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { ConfirmButton } from "@/shared/components/ui/confirm-button.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { notify } from "@/shared/components/ui/notices.tsx";

const cannotSend = "We couldn't send your answer. Check your signal and try again.";

export function Invitations() {
  const { state } = useTrips();
  return state.invitations.map((invitation) => (
    <InvitationCard key={invitation.id} invitation={invitation} />
  ));
}

function InvitationCard({ invitation: { id, from, dates } }: { invitation: Invitation }) {
  const { store } = useTrips();
  const navigate = useNavigate();
  const [, setBookingDraft] = useBookingDraft();
  const [isBusy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const answer = async (send: typeof store.accept) => {
    const result = await send(id);
    if (result === "ended")
      notify("error", "This invite has ended", `Ask ${from} to add you again.`);
    return result;
  };
  const accept = async () => {
    if (isBusy) return;
    setBusy(true);
    setFailed(false);
    const result = await answer(store.accept);
    setBusy(false);
    setFailed(result === "unreachable");
    if (result !== "done") return;
    setBookingDraft(null);
    navigate("/trip", { viewTransition: true });
    notify("success", "You're on the trip", `Shared by ${from}`);
  };
  return (
    <Section title="Accept this trip?">
      <div className="space-y-3">
        <p className="wrap-anywhere">
          <span className="font-semibold">{from}</span> wants to share{" "}
          {dates ? `a trip with you, ${tripName({ dates })}.` : "a trip with you."}
        </p>
        <p className="text-muted">
          You'll both be able to see it and change it. Everyone on the trip will see your name and
          email address.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={accept}>
            {isBusy ? "Sending…" : "Accept trip"}
          </Button>
          <ConfirmButton
            label="No thanks"
            title="Turn down this trip?"
            description={`If you change your mind, ${from} will need to add you again.`}
            confirmLabel="Turn it down"
            workingLabel="Sending…"
            problem={cannotSend}
            onConfirm={async () => (await answer(store.turnDown)) !== "unreachable"}
          />
        </div>
        {failed && (
          <p role="alert" className="font-semibold text-bad">
            {cannotSend}
          </p>
        )}
      </div>
    </Section>
  );
}
