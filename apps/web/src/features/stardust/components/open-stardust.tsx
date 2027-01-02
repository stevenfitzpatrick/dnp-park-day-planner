import type { ComponentProps } from "react";
import { BrightButton } from "@/shared/components/ui/button.tsx";
import { stardustPanel, useStardustOpen } from "../state/panel.ts";
import { StardustIcon } from "./stardust-icon.tsx";

export const openStardustId = (isWide: boolean) =>
  isWide ? "open-stardust-floating" : "open-stardust-tab";

const sizes = { tabBar: 28, floating: 30 };

export function OpenStardust({ place }: Pick<ComponentProps<typeof BrightButton>, "place">) {
  const isOpen = useStardustOpen();
  return (
    <BrightButton
      id={openStardustId(place === "floating")}
      label="Open Stardust"
      place={place}
      isHidden={isOpen && place === "floating"}
      onPress={() => stardustPanel.show(true)}
    >
      <StardustIcon size={sizes[place]} />
    </BrightButton>
  );
}
