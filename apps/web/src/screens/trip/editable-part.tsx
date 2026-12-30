import { Pencil } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useLocation } from "react-router";
import { Button, IconButton } from "../../ui/controls.tsx";
import { focusOnMount } from "../../ui/focus.ts";
import { useBookingDraft } from "./booking-draft.tsx";

export type TripPart = "hotel" | "dates" | "people" | "extras" | "bookings" | "preferences";

export function EditablePart({
  part,
  name,
  Heading,
  title,
  form,
  children,
}: {
  part: TripPart;
  name: string;
  Heading: "h2" | "h3";
  title?: ReactNode;
  form: (done: () => void) => ReactNode;
  children: ReactNode;
}) {
  const { hash } = useLocation();
  const [bookingDraft] = useBookingDraft();
  const isLinkedTo = hash === `#${part}`;
  const [isEditing, setEditing] = useState(
    isLinkedTo || (part === "bookings" && bookingDraft !== null),
  );
  const [takesFocus, setTakesFocus] = useState(isLinkedTo);
  const show = (editing: boolean) => {
    setEditing(editing);
    setTakesFocus(true);
  };
  if (isEditing)
    return (
      <div className="min-w-0 space-y-3">
        <Heading
          ref={takesFocus ? focusOnMount : undefined}
          id={part}
          tabIndex={-1}
          className="scroll-mt-40 font-bold text-title text-xl"
        >
          {name}
        </Heading>
        {form(() => show(false))}
      </div>
    );
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <Heading className={title ? "wrap-anywhere mb-1 font-bold text-title text-xl" : "sr-only"}>
          {title ?? name}
        </Heading>
        {children}
      </div>
      <div className="-my-2 -mr-2 shrink-0">
        <IconButton
          variant="onCard"
          label={`Edit ${name.toLowerCase()}`}
          takesFocus={takesFocus}
          onPress={() => show(true)}
        >
          <Pencil aria-hidden="true" size={20} />
        </IconButton>
      </div>
    </div>
  );
}

export function DoneButton({ onPress }: { onPress: () => void }) {
  return (
    <div className="grid pt-2 desk:flex">
      <Button variant="primary" onClick={onPress}>
        Done
      </Button>
    </div>
  );
}
