import { bindViewport } from "@ui-sdk/core";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { iconButtonClass } from "./button.tsx";

const followKeyboard = (panel: HTMLElement | null) => (panel ? bindViewport(panel) : undefined);

/** A column beside a page that stays usable, or the whole screen on a phone. */
export function SidePanel({
  title,
  isWide,
  openedBy,
  open,
  onOpenChange,
  actions,
  children,
}: {
  title: string;
  isWide: boolean;
  openedBy: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog
      presentation="dialog"
      modal={!isWide}
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
    >
      <DialogContent
        ref={followKeyboard}
        data-side-panel={isWide ? "column" : "screen"}
        initialFocus={isWide ? "textarea" : "content"}
        finalFocus={`#${openedBy}`}
        className="side-panel m-0 flex flex-col bg-surface p-0 text-ink outline-none"
      >
        <div className="flex items-center gap-1 pt-[max(0.5rem,env(safe-area-inset-top))] pr-2 pb-1 pl-card">
          <DialogTitle className="min-w-0 flex-1 truncate font-medium font-stardust text-[17px] tracking-[-0.01em]">
            {title}
          </DialogTitle>
          {actions}
          <DialogClose aria-label={`Close ${title}`} className={iconButtonClass("onCard")}>
            <X aria-hidden="true" size={22} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
