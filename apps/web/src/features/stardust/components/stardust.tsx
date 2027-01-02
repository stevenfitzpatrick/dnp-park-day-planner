import { lazy, Suspense, useState } from "react";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { DidNotLoadHere } from "@/shared/components/did-not-load-here.tsx";
import { useStardustOpen } from "../state/panel.ts";
import { Frame } from "./frame.tsx";
import { OpenStardust } from "./open-stardust.tsx";

const StardustPanel = lazy(() =>
  import("./stardust-panel.tsx").then(
    ({ StardustPanel }) => ({ default: StardustPanel }),
    () => ({ default: PanelDidNotLoad }),
  ),
);

function PanelDidNotLoad() {
  return (
    <Frame>
      <div className="px-card">
        <DidNotLoadHere />
      </div>
    </Frame>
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
