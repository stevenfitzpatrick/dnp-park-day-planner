import { lazy, Suspense, useState } from "react";
import { DidNotLoadHere } from "@/shared/components/did-not-load-here.tsx";
import { SidePanel } from "@/shared/components/ui/side-panel.tsx";
import { useWideScreen } from "@/shared/hooks/use-wide-screen.ts";
import { stardustPanel, useStardustOpen } from "../state/panel.ts";
import { OpenStardust, openStardustId } from "./open-stardust.tsx";

const StardustPanel = lazy(() =>
  import("./stardust-panel.tsx").then(
    ({ StardustPanel }) => ({ default: StardustPanel }),
    () => ({ default: PanelDidNotLoad }),
  ),
);

function PanelDidNotLoad() {
  const isWide = useWideScreen();
  return (
    <SidePanel
      title="Stardust"
      isWide={isWide}
      openedBy={openStardustId(isWide)}
      open={useStardustOpen()}
      onOpenChange={stardustPanel.show}
      actions={null}
    >
      <div className="px-card">
        <DidNotLoadHere />
      </div>
    </SidePanel>
  );
}

/** Nothing of the chat is downloaded until someone opens it for the first time. */
export function Stardust() {
  const isOpen = useStardustOpen();
  const [wasOpened, setOpened] = useState(isOpen);
  if (isOpen && !wasOpened) setOpened(true);
  return (
    <>
      <OpenStardust place="floating" />
      {wasOpened && (
        <Suspense>
          <StardustPanel />
        </Suspense>
      )}
    </>
  );
}
