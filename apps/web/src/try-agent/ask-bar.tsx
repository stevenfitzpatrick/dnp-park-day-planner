import { useState } from "react";
import { useWideScreen } from "../state/wide-screen.ts";
import { AskBar, SheetOrDialog, SidePanel } from "../ui/controls.tsx";
import { AskBox, Conversation, SheetFoot, Starters } from "./conversation.tsx";
import { useHelper } from "./helper.ts";
import { HelperStar } from "./star.tsx";
import { voice } from "./voice.ts";

/** Look 1: a box under the suggestion that opens a sheet, or a panel beside the page. */
export function AskOnCard() {
  const [isOpen, setOpen] = useState(false);
  const helper = useHelper();
  const Sheet = useWideScreen() ? SidePanel : SheetOrDialog;
  const hasStarted = helper.messages.length > 0;
  return (
    <div className="border-line border-t pt-4 desk:lg:col-span-2">
      <AskBar
        label="Ask for something else"
        icon={
          <span className="text-accent">
            <HelperStar />
          </span>
        }
        onOpen={() => setOpen(true)}
        onTalk={() => {
          setOpen(true);
          voice.listen(helper.ask);
        }}
      />
      <Sheet
        title={hasStarted ? "Your day helper" : "What do you fancy?"}
        intro={hasStarted ? "" : "I can see your day, the queues and the weather."}
        open={isOpen}
        onOpenChange={(open) => {
          setOpen(open);
          if (!open) voice.stop();
        }}
      >
        {hasStarted ? (
          <Conversation helper={helper} />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto px-card pt-1">
            <Starters onAsk={helper.ask} />
          </div>
        )}
        <SheetFoot>
          <AskBox
            helper={helper}
            label={hasStarted ? "Ask something else" : "Ask about your day"}
          />
        </SheetFoot>
      </Sheet>
    </div>
  );
}
