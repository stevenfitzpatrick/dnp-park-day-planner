import { Route, Utensils } from "lucide-react";
import { Suspense, useState } from "react";
import { QuickAddList } from "../screens/quick-add.tsx";
import { useWideScreen } from "../state/wide-screen.ts";
import { BottomSheet, Button, Chip, TallDialog } from "../ui/controls.tsx";
import { AskBox, Conversation, SheetFoot } from "./conversation.tsx";
import { useHelper } from "./helper.ts";
import { HelperStar } from "./star.tsx";
import { voice } from "./voice.ts";

/** Look 2: the + takes a wish as well as a name. Typing narrows the list, and sending asks. */
export function AddOrAsk({
  day,
  open,
  onOpenChange,
}: {
  day: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const helper = useHelper();
  const [draft, setDraft] = useState("");
  const Sheet = useWideScreen() ? TallDialog : BottomSheet;
  const hasStarted = helper.messages.length > 0;
  const change = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) voice.stop();
  };
  return (
    <Sheet
      title="Add or ask"
      intro={hasStarted ? "" : "Type a name to add it, or say what you want."}
      open={open}
      onOpenChange={change}
    >
      {hasStarted ? (
        <>
          <Conversation helper={helper} />
          <SheetFoot>
            <AskBox helper={helper} label="Ask something else" />
            <div className="grid">
              <Button variant="quiet" onClick={helper.startAgain}>
                Back to the list
              </Button>
            </div>
          </SheetFoot>
        </>
      ) : (
        <>
          <div className="space-y-3 px-card pb-2">
            <AskBox
              helper={helper}
              label="Something gentle for the kids?"
              draft={draft}
              onDraft={setDraft}
              startIcon={
                <span className="text-accent">
                  <HelperStar />
                </span>
              }
            />
            <div className="flex flex-wrap gap-2">
              <Chip onPress={() => helper.ask("Plan our evening")}>
                <Route aria-hidden="true" size={18} /> Plan our evening
              </Chip>
              <Chip onPress={() => helper.ask("Where can we eat now?")}>
                <Utensils aria-hidden="true" size={18} /> Food now
              </Chip>
            </div>
          </div>
          <Suspense>
            <QuickAddList day={day} query={draft} onAdded={() => change(false)} />
          </Suspense>
        </>
      )}
    </Sheet>
  );
}
