import { useState } from "react";
import { useNavigate } from "react-router";
import { Button, Panel, ToggleChoice } from "../ui/controls.tsx";
import {
  designs,
  maySignIn,
  newStore,
  type PersonId,
  people,
  personIds,
  savePhoneTrip,
  shouldOfferToSave,
  signIn,
} from "./account.ts";
import { useAccount } from "./account-context.tsx";
import { Face, tripName } from "./parts.tsx";

const names = {
  "1": "Cards on the Trip screen",
  "2": "Account button in the header",
  "3": "Panel from the bottom",
  "4": "A My trips page",
  "5": "Inside Who's going",
};

export function PreviewBar() {
  const { store, change } = useAccount();
  const navigate = useNavigate();
  return (
    <aside
      aria-label="Preview controls"
      className="gutter relative z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-line border-b bg-surface py-2 text-ink"
    >
      <p className="text-sm">
        <strong>Preview only.</strong> Design {store.design}: {names[store.design]}
      </p>
      <div className="flex flex-wrap items-center gap-x-2">
        <ToggleChoice
          label="Design"
          options={designs.map((id) => ({ id, name: id }))}
          value={store.design}
          onChange={(design) => {
            change((now) => ({ ...now, design }));
            navigate("/trip");
          }}
        />
        <Button
          variant="quiet"
          onClick={() => {
            change((now) => newStore(now.design));
            navigate("/app");
          }}
        >
          Start again
        </Button>
      </div>
      <PretendGoogle />
      <OfferToSave />
    </aside>
  );
}

function PretendGoogle() {
  const { store, change, signingIn, setSigningIn } = useAccount();
  const [refused, setRefused] = useState<PersonId>();
  const show = (open: boolean) => {
    setSigningIn(open);
    setRefused(undefined);
  };
  return (
    <Panel
      title={refused ? "This account hasn't been invited" : "Pretend Google sign-in"}
      description={
        refused
          ? "Ask the person who told you about the planner to invite this address, or try another account."
          : "Nothing real happens here. Choose who to be."
      }
      open={signingIn}
      onOpenChange={show}
    >
      {refused ? (
        <Button onClick={() => setRefused(undefined)}>Choose another account</Button>
      ) : (
        <ul>
          {personIds.map((id) => (
            <li key={id} className="flex items-center gap-3 border-line border-t py-3">
              <Face name={people[id].name} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{people[id].name}</p>
                <p className="text-muted text-sm">{people[id].note}</p>
              </div>
              <Button
                onClick={() => {
                  if (!maySignIn(store, id)) {
                    setRefused(id);
                    return;
                  }
                  change((now) => signIn(now, id));
                  show(false);
                }}
              >
                Choose <span className="sr-only">{people[id].name}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function OfferToSave() {
  const { store, change } = useAccount();
  const keep = () => change((now) => ({ ...now, keepOnPhone: true }));
  return (
    <Panel
      title="Save this trip to your account?"
      description="You added a trip on this phone. Save it to open it on any phone and share it."
      open={shouldOfferToSave(store)}
      onOpenChange={(open) => {
        if (!open) keep();
      }}
    >
      {store.phoneTrip && <p className="pb-3 font-bold">{tripName(store.phoneTrip)}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => change(savePhoneTrip)}>
          Save to my account
        </Button>
        <Button onClick={keep}>Keep it on this phone only</Button>
      </div>
    </Panel>
  );
}
