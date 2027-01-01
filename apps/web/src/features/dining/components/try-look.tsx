import { useSyncExternalStore } from "react";
import { Button } from "@/shared/components/ui/button.tsx";

const looks = [1, 2, 3, 4, 5] as const;
const key = "try-look";
const listeners = new Set<() => void>();
let current = Number(localStorage.getItem(key)) || 1;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useLook = () => useSyncExternalStore(subscribe, () => current);

function choose(look: number) {
  current = look;
  localStorage.setItem(key, String(look));
  for (const listener of listeners) listener();
}

export function LookSwitch() {
  const look = useLook();
  return (
    <fieldset className="fixed inset-x-2 desk:inset-x-auto desk:right-4 desk:bottom-4 bottom-[calc(96px+env(safe-area-inset-bottom))] z-40 flex items-center justify-center gap-1 rounded-full border border-line bg-surface p-1 shadow-lg">
      <legend className="sr-only">Try a look</legend>
      <span aria-hidden="true" className="px-2 font-bold text-muted text-sm">
        Look
      </span>
      {looks.map((each) => (
        <Button
          key={each}
          variant={each === look ? "primary" : "secondary"}
          onClick={() => choose(each)}
        >
          {each}
        </Button>
      ))}
    </fieldset>
  );
}
