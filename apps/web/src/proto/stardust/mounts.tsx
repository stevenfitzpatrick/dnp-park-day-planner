import { Button } from "@ui-sdk/react/button";
import { useWideScreen } from "@/shared/hooks/use-wide-screen.ts";
import { Dock } from "./dock.tsx";
import { StardustIcon } from "./icon.tsx";
import { openStardust } from "./store.ts";
import "./proto.css";

export function StardustMount() {
  return <Dock wide={useWideScreen()} />;
}

export function TabBarStardust() {
  return (
    <Button
      aria-label="Open Stardust"
      onClick={() => openStardust()}
      className="grid size-[50px] place-items-center rounded-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill active:scale-[0.97]"
    >
      <StardustIcon size={28} />
    </Button>
  );
}
