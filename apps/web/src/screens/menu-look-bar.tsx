import { Paintbrush } from "lucide-react";
import { useState } from "react";
import { chooseMenuLook, menuLooks, useMenuLook } from "../state/menu-look.ts";
import { Button, ToggleChoice } from "../ui/controls.tsx";

export function MenuLookBar() {
  const look = useMenuLook();
  const [open, setOpen] = useState(true);
  return (
    <aside
      aria-label="Try a menu look"
      className="fixed right-[16px] bottom-[16px] z-20 hidden max-w-[min(58rem,calc(100vw-32px))] rounded-3xl border border-line bg-surface p-[12px] text-ink shadow-scene desk:block"
    >
      <div className="flex items-center justify-between gap-4">
        {open && <p className="pl-1 font-bold text-title">Try a menu look, then scroll</p>}
        <Button variant="quiet" onClick={() => setOpen(!open)}>
          <Paintbrush aria-hidden="true" size={18} /> {open ? "Hide this box" : "Menu looks"}
        </Button>
      </div>
      {open && (
        <ToggleChoice
          label="Menu look"
          options={menuLooks}
          value={look}
          onChange={chooseMenuLook}
        />
      )}
    </aside>
  );
}
