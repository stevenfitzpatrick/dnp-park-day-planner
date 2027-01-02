import type { ReactNode } from "react";
import { SidePanel } from "@/shared/components/ui/side-panel.tsx";
import { useWideScreen } from "@/shared/hooks/use-wide-screen.ts";
import { stardustPanel, useStardustOpen } from "../state/panel.ts";
import { openStardustId } from "./open-stardust.tsx";

export function Frame({ actions = null, children }: { actions?: ReactNode; children: ReactNode }) {
  const isWide = useWideScreen();
  return (
    <SidePanel
      title="Stardust"
      isWide={isWide}
      openedBy={openStardustId(isWide)}
      open={useStardustOpen()}
      onOpenChange={stardustPanel.show}
      actions={actions}
    >
      {children}
    </SidePanel>
  );
}
