import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useCurrentTime } from "../state/clock.ts";
import { useFactsForHelper } from "../state/use-whats-next.ts";
import { useWideScreen } from "../state/wide-screen.ts";
import { Button, DetailsPopover, SwitchField, ToggleChoice } from "../ui/controls.tsx";
import { clearTheDay } from "./add-ideas.ts";
import { plannerFacts, useHelper } from "./helper.ts";
import { type Look, tryOut, useTryOut } from "./settings.ts";
import { voice } from "./voice.ts";

const looks: { id: Look; name: string; about: string }[] = [
  { id: "1", name: "1", about: "Ask bar" },
  { id: "2", name: "2", about: "One +" },
  { id: "3", name: "3", about: "Talk to it" },
  { id: "4", name: "4", about: "Side by side" },
  { id: "5", name: "5", about: "Smarter card" },
];

if (!tryOut.current().isSetUp) {
  clearTheDay();
  tryOut.change({ isSetUp: true });
}

export function TryOutBar() {
  const { look, isAfternoon, hasSignal } = useTryOut();
  const isWide = useWideScreen();
  const navigate = useNavigate();
  const { startAgain } = useHelper();
  const facts = useFactsForHelper(useCurrentTime());
  useEffect(() => {
    plannerFacts.current = facts;
  }, [facts]);
  const change = (next: Look) => {
    voice.stop();
    tryOut.change({ look: next });
    void navigate(next === "4" || (next === "2" && isWide) ? "/today" : "/app");
  };
  return (
    <aside
      aria-label="Try-out controls"
      className="relative z-20 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-line border-b bg-surface px-3 py-1.5 text-ink [&_button]:px-3"
    >
      <ToggleChoice label="Which look to try" options={looks} value={look} onChange={change} />
      <DetailsPopover
        title="About this try-out"
        align="end"
        triggerClass="min-h-[44px] rounded-full font-semibold text-accent text-sm underline underline-offset-4"
        trigger={`${looks.find(({ id }) => id === look)?.about}: options`}
      >
        <div className="space-y-3">
          <p>
            A pretend AI picks the answers, so it only understands simple asks: gentle, indoors, a
            short queue, food, shows, planning the evening, or changing a booking. The rides, show
            times and queues are today's real ones. Once the parks shut, queues show their usual
            length.
          </p>
          <SwitchField
            label="Pretend it's 15:40"
            checked={isAfternoon}
            onChange={(checked) => {
              tryOut.change({ isAfternoon: checked });
              window.location.reload();
            }}
          />
          <SwitchField
            label="Pretend there's no signal"
            checked={!hasSignal}
            onChange={(checked) => tryOut.change({ hasSignal: !checked })}
          />
          <div className="grid">
            <Button
              onClick={() => {
                startAgain();
                clearTheDay();
              }}
            >
              Start this look again
            </Button>
          </div>
        </div>
      </DetailsPopover>
    </aside>
  );
}
