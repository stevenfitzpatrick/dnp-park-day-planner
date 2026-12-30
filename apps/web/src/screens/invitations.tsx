import { useState } from "react";
import { useNavigate } from "react-router";
import { useTrips } from "../state/trip-context.tsx";
import type { Invitation } from "../state/trip-library.ts";
import { Button, ConfirmButton, notify } from "../ui/controls.tsx";
import { Section } from "../ui/layout.tsx";
import { useBookingDraft } from "./trip/booking-draft.tsx";
import { tripName } from "./trips.tsx";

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
  const [problem, setProblem] = useState<string | null>(null);
  const answer = async (send: (id: string) => Promise<"done" | "ended" | "unreachable">) => {
    if (isBusy) return false;
    setBusy(true);
    setProblem(null);
    const result = await send(id);
    setBusy(false);
    if (result === "ended")
      notify("error", "This invite has ended", `Ask ${from} to add you again.`);
    if (result === "unreachable")
      setProblem("We couldn't send your answer. Check your signal and try again.");
    return result === "done";
  };
  const accept = async () => {
    if (!(await answer(store.accept))) return;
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
            onConfirm={() => void answer(store.turnDown)}
          />
        </div>
        {problem && (
          <p role="alert" className="font-semibold text-bad">
            {problem}
          </p>
        )}
      </div>
    </Section>
  );
}
