import { clickEffects, clickLooks, useClickLook } from "../ui/click-effects.ts";
import { ToggleChoice } from "../ui/controls.tsx";

export function ClickEffectSwitcher() {
  const look = useClickLook();
  return (
    <aside
      aria-label="Try a click effect"
      className="fixed right-[16px] bottom-[calc(94px+env(safe-area-inset-bottom,0px))] z-10 space-y-2 rounded-3xl border-2 border-accent border-dashed bg-surface p-[10px] text-ink text-sm shadow-scene desk:bottom-[16px]"
    >
      <p className="px-1 font-semibold">{clickLooks.find(({ id }) => id === look)?.about}</p>
      <ToggleChoice
        label="Click effect"
        options={clickLooks}
        value={look}
        onChange={clickEffects.show}
      />
    </aside>
  );
}
