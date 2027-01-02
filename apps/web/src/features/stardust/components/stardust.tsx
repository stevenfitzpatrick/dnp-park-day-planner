import { lazy, Suspense, useState } from "react";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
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

/** Only for people signed in, and nothing of the chat is downloaded until they first open it. */
export function Stardust() {
  const { account } = useRememberedAccount();
  return account && <StardustOf key={account.email} />;
}

function StardustOf() {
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
