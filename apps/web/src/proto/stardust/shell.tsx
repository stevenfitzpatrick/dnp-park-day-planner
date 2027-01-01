import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { SquarePen, X } from "lucide-react";
import type { ReactNode } from "react";
import { newChat, set, useProto } from "./store.ts";

export const iconButton =
  "grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper active:scale-[0.97]";

export function Surface({
  modal,
  wide,
  className,
  backdrop = false,
  children,
}: {
  modal: boolean;
  wide: boolean;
  className: string;
  backdrop?: boolean;
  children: ReactNode;
}) {
  const { open } = useProto();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => set({ open: next })}
      modal={modal}
      presentation="dialog"
    >
      {backdrop && <DialogBackdrop className="fixed inset-0 m-0 bg-black/50 dim-motion" />}
      <DialogContent
        initialFocus={wide ? "textarea" : "content"}
        className={`m-0 p-0 text-ink outline-none ${className}`}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Top({
  title = "Stardust",
  leading,
  extra,
}: {
  title?: string;
  leading?: ReactNode;
  extra?: ReactNode;
}) {
  const { messages } = useProto();
  return (
    <div className="flex items-center gap-1 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1">
      {leading}
      <DialogTitle className="min-w-0 flex-1 truncate pl-2 font-menu-title font-semibold text-title text-xl">
        {title || <span className="sr-only">Stardust</span>}
      </DialogTitle>
      {extra}
      {messages.length > 0 && (
        <Button aria-label="New chat" onClick={newChat} className={iconButton}>
          <SquarePen aria-hidden="true" size={20} />
        </Button>
      )}
      <DialogClose aria-label="Close Stardust" className={iconButton}>
        <X aria-hidden="true" size={22} />
      </DialogClose>
    </div>
  );
}
