import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Tabs, TabsList, TabsPanel, TabsTab, TabsTabIcon } from "@ui-sdk/react/tabs";
import { type LucideIcon, X } from "lucide-react";
import type { ReactNode } from "react";
import { buttonClass } from "./button.tsx";

const popUpShape =
  "bg-surface text-left text-ink outline-none data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-0 data-[presentation=dialog]:m-auto data-[presentation=dialog]:rounded-3xl data-[presentation=dialog]:border data-[presentation=dialog]:border-line data-[presentation=dialog]:dialog-motion data-[presentation=sheet]:rounded-t-[28px]";

const smallPopUp = `group/sheet rounded-scroller overscroll-contain p-card ${popUpShape} data-[presentation=dialog]:h-fit data-[presentation=dialog]:max-h-[calc(100dvh-32px)] data-[presentation=sheet]:max-h-[min(88dvh,var(--available-height))] data-[presentation=sheet]:pt-0 data-[presentation=sheet]:pb-[max(24px,env(safe-area-inset-bottom))]`;

const SheetHandle = () => (
  <span
    aria-hidden="true"
    className="mx-auto mt-2 mb-3 block h-[4px] w-[36px] shrink-0 rounded-full bg-line group-data-[presentation=dialog]/sheet:hidden"
  />
);

export function GuideDialog({
  title,
  description,
  action,
  insteadOfOpening,
  children,
}: {
  title: string;
  description: string;
  action: ReactNode;
  insteadOfOpening: () => boolean;
  children: ReactNode;
}) {
  return (
    <Dialog
      presentation="auto"
      onOpenChange={(open, details) => {
        if (open && insteadOfOpening()) details.cancel();
      }}
    >
      <DialogTrigger className={buttonClass("quiet")}>{title}</DialogTrigger>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className={`${smallPopUp} space-y-3 data-[presentation=dialog]:w-[min(26rem,calc(100vw-32px))]`}
      >
        <SheetHandle />
        <DialogTitle className="font-bold text-title text-xl">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {children}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <DialogClose className={buttonClass("secondary")}>Close</DialogClose>
          {action}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Panel({
  title,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog presentation="auto" open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className={`${smallPopUp} data-[presentation=dialog]:w-[min(28rem,calc(100vw-32px))]`}
      >
        <SheetHandle />
        <div className="mb-2 flex items-start justify-between gap-3">
          <DialogTitle className="pt-2 font-bold text-title text-xl">{title}</DialogTitle>
          <DialogClose
            aria-label="Close"
            className="-mr-2 grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
          >
            <X aria-hidden="true" size={22} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** A sheet from the bottom on a phone, a centred dialog everywhere else. */
export function SheetOrDialog({
  title,
  intro,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  intro: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog presentation="auto" open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className={`group/sheet flex flex-col ${popUpShape} data-[presentation=dialog]:h-[min(42rem,calc(100dvh-32px))] data-[presentation=sheet]:h-[min(42rem,88dvh)] data-[presentation=dialog]:w-[min(32rem,calc(100vw-32px))] data-[presentation=sheet]:max-h-(--available-height) data-[presentation=dialog]:overflow-hidden data-[presentation=dialog]:pt-5`}
      >
        <SheetHandle />
        <div className="flex items-start gap-3 px-card pb-3">
          <div className="min-w-0 flex-1">
            <DialogTitle className="font-bold text-title text-xl leading-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="text-muted">{intro}</DialogDescription>
          </div>
          <DialogClose
            aria-label="Close"
            className="-mt-1.5 -mr-1.5 grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
          >
            <X aria-hidden="true" size={22} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

type PanelPage = { id: string; name: string; icon: LucideIcon; content: ReactNode };

const backToTop = ({ currentTarget }: { currentTarget: Element }) => {
  const panel = currentTarget.closest("dialog, [role=dialog]");
  if (panel) panel.scrollTop = 0;
};

export function PagedPanelLink({
  title,
  intro,
  picture,
  trigger,
  triggerClass,
  pages,
  keepsHeight = false,
  className = "",
  children,
}: {
  title: string;
  intro: string;
  picture: ReactNode;
  trigger: ReactNode;
  triggerClass: string;
  pages: PanelPage[];
  keepsHeight?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const [first] = pages;
  if (!first) return null;
  const hasTabs = pages.length > 1;
  return (
    <Dialog>
      <DialogTrigger className={triggerClass}>{trigger}</DialogTrigger>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className={`fixed inset-0 m-auto dialog-motion max-h-[calc(100dvh-32px)] w-[min(30rem,calc(100vw-24px))] rounded-scroller rounded-3xl border border-line bg-surface text-ink outline-none tall:scroll-pt-36 ${hasTabs || keepsHeight ? "scrollbar-gutter-stable h-[52rem]" : "h-fit"} ${className}`}
      >
        <Tabs defaultValue={first.id}>
          <div className="tall:sticky top-0 z-10 bg-(image:--panel-top) bg-surface pt-[16px] pr-[calc(var(--spacing-card)-var(--scrollbar-space))] pl-card">
            <div className={`flex items-start gap-3 pb-3 ${hasTabs ? "" : "border-line border-b"}`}>
              {picture}
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-balance font-bold text-2xl text-title leading-tight">
                  {title}
                </DialogTitle>
                <p className="text-muted">{intro}</p>
              </div>
              <DialogClose
                aria-label="Close"
                className="-mt-1.5 -mr-1.5 desk:-mr-2.5 grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
              >
                <X aria-hidden="true" size={22} />
              </DialogClose>
            </div>
            {hasTabs && (
              <TabsList
                aria-label={title}
                className="@container flex flex-wrap border-line border-b"
              >
                {pages.map(({ id, name, icon: Icon }) => (
                  <TabsTab
                    key={id}
                    value={id}
                    onClick={backToTop}
                    className="relative -mb-px flex min-h-[48px] flex-auto @min-[17.5rem]:flex-row flex-col items-center justify-center @min-[17.5rem]:gap-1.5 gap-0.5 whitespace-nowrap rounded-lg px-1.5 @max-[17.5rem]:py-1.5 text-muted -outline-offset-7 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] hover:text-ink data-selected:after:bg-accent data-selected:font-semibold data-selected:text-accent"
                  >
                    <TabsTabIcon className="shrink-0">
                      <Icon aria-hidden="true" size={18} />
                    </TabsTabIcon>
                    <span
                      data-label={name}
                      className="before:invisible before:block before:h-0 before:overflow-hidden before:font-semibold before:content-[attr(data-label)]"
                    >
                      {name}
                    </span>
                  </TabsTab>
                ))}
              </TabsList>
            )}
          </div>
          <div className="pt-6 pr-[calc(var(--spacing-card)-var(--scrollbar-space))] pb-[20px] pl-card">
            {hasTabs
              ? pages.map(({ id, content }) => (
                  <TabsPanel key={id} value={id}>
                    {content}
                  </TabsPanel>
                ))
              : first.content}
            {children}
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
