import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { type ReactNode, useState } from "react";
import { buttonClass, iconButtonClass } from "./button.tsx";

export function ConfirmButton({
  look = "text",
  label,
  title,
  description,
  confirmLabel,
  workingLabel = confirmLabel,
  problem,
  onConfirm,
}: {
  look?: "text" | "icon";
  label: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  workingLabel?: string;
  problem?: string;
  /** A promise keeps the question open until it settles. False means it didn't work. */
  onConfirm: () => undefined | Promise<boolean>;
}) {
  const [failed, setFailed] = useState(false);
  const confirm = () => {
    setFailed(false);
    return onConfirm()?.then((worked) => {
      if (worked) return;
      setFailed(true);
      throw new Error(problem);
    });
  };
  return (
    <AlertDialog
      pendingAnnouncement={workingLabel}
      onOpenChange={(open) => {
        if (open) setFailed(false);
      }}
    >
      <AlertDialogTrigger
        className={look === "icon" ? iconButtonClass("onCard") : buttonClass("quiet")}
      >
        {label}
      </AlertDialogTrigger>
      <AlertDialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <AlertDialogContent className="fixed inset-0 m-auto dialog-motion h-fit w-[min(26rem,calc(100vw-32px))] space-y-3 rounded-3xl border border-line bg-surface p-card text-ink">
        <AlertDialogTitle className="font-bold text-title text-xl">{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <p role="alert" className="font-semibold text-bad empty:hidden">
          {failed && problem}
        </p>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <AlertDialogClose className={`${buttonClass("secondary")} data-disabled:opacity-50`}>
            Cancel
          </AlertDialogClose>
          <AlertDialogClose className={buttonClass("primary")} action={confirm}>
            {({ pending }) => (pending ? workingLabel : confirmLabel)}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
