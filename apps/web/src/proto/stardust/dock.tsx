import { Button } from "@ui-sdk/react/button";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { QuickAdd } from "@/features/day-plan/components/quick-add.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { Composer, Starters, Transcript } from "./chat.tsx";
import { StardustIcon } from "./icon.tsx";
import { iconButton, Surface, Top } from "./shell.tsx";
import { set, useProto } from "./store.ts";

const launcher =
  "fixed bottom-6 z-30 grid size-[56px] place-items-center rounded-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent shadow-scene active:scale-[0.97]";

function Launcher() {
  const { open } = useProto();
  if (open) return null;
  return (
    <Button
      aria-label="Ask Stardust"
      title="Ask Stardust"
      onClick={() => set({ open: true })}
      className={`${launcher} right-6`}
    >
      <StardustIcon size={30} />
    </Button>
  );
}

const Greeting = ({ children }: { children: string }) => (
  <h3 className="text-balance font-menu-title font-semibold text-3xl text-title leading-tight">
    {children}
  </h3>
);

/* A column beside the page, like a Claude side panel. The page stays usable. */
export function Dock({ wide }: { wide: boolean }) {
  const { open } = useProto();
  const today = useToday();
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-sd-docked", wide && open);
    return () => document.documentElement.removeAttribute("data-sd-docked");
  }, [wide, open]);
  return (
    <>
      {wide && <Launcher />}
      <Surface
        wide={wide}
        modal={!wide}
        className={`sd-move fixed z-30 flex flex-col bg-surface ${wide ? "inset-y-0 right-0 left-auto h-dvh max-h-none w-[400px] border-line border-l [--sd-from:100%_0]" : "inset-0 h-dvh max-h-none w-full max-w-none [--sd-from:0_100%]"}`}
      >
        <Top />
        <Transcript
          empty={
            <div className="my-auto space-y-5 py-4">
              <Greeting>Where shall the day go?</Greeting>
              <Starters layout="rows" />
            </div>
          }
        />
        <div className="px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Composer
            before={
              <Button
                aria-label="Add to your day"
                onClick={() => setAdding(true)}
                className={iconButton}
              >
                <Plus aria-hidden="true" size={24} />
              </Button>
            }
          />
        </div>
        <QuickAdd day={today} open={adding} onOpenChange={setAdding} />
      </Surface>
    </>
  );
}
