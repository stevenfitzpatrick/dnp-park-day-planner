import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { Check, CircleAlert, X } from "lucide-react";

const toaster = createToaster({ duration: 6000 });

export const notify = (type: "success" | "error", title: string, description: string) => {
  toaster[type](title, { description });
};

export const notifyWithUndo = ({
  title,
  description,
  onUndo,
}: {
  title: string;
  description: string;
  onUndo: () => void;
}) => {
  toaster.success(title, {
    id: "undo",
    description,
    action: { label: "Undo", onAction: () => onUndo() },
  });
};

const noticeButton =
  "min-h-[44px] shrink-0 whitespace-nowrap rounded-full border border-field px-4 font-semibold text-accent hover:bg-paper";

export function Notices() {
  return (
    <ToastRegion toaster={toaster} className="notices">
      {({ type, action }) => (
        <Toast className="notice flex flex-wrap items-center gap-x-3 rounded-[31px] border border-line bg-surface py-2 pr-2 pl-4 text-ink shadow-lg">
          {type === "success" ? (
            <Check aria-hidden="true" size={22} className="shrink-0 text-accent" />
          ) : (
            <CircleAlert aria-hidden="true" size={22} className="shrink-0 text-bad" />
          )}
          <div className="wrap-anywhere min-w-0 flex-1">
            <ToastTitle className="font-semibold" />
            <ToastDescription className="text-muted text-sm" />
          </div>
          {action && <ToastAction className={noticeButton} />}
          <ToastClose
            aria-label="Close"
            className="grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
          >
            <X aria-hidden="true" size={20} />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
