import { useLocation, useNavigate } from "react-router";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { Button } from "@/shared/components/ui/button.tsx";
import { Brand } from "./brand.tsx";
import { stepsFor } from "./setup-steps.ts";
import { ThemeToggle } from "./theme-toggle.tsx";

export function SetupHeader({ still }: { still: boolean }) {
  const { trip, dispatch } = useTrip();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const steps = stepsFor(trip.plan);
  const current = steps.findIndex((step) => step.path === pathname);
  const step = steps[current];
  return (
    <header
      className={`gutter header-edge top-0 z-10 bg-night pt-[env(safe-area-inset-top)] text-white ${step ? "setup-bar tall:sticky" : ""}`}
    >
      <div className="flex items-center gap-3">
        <div className="grid min-w-0 flex-1 items-center *:[grid-area:1/1]">
          <Brand />
          {step && (
            <p
              aria-hidden="true"
              className="setup-bar-step pointer-events-none min-w-0 py-2 pl-[40px] leading-tight"
            >
              <span className="block text-sm">
                Step {current + 1} of {steps.length}
              </span>
              <span className="block truncate font-bold text-lg">{step.title}</span>
            </p>
          )}
        </div>
        <ThemeToggle still={still} />
        {step && (
          <Button
            variant="onNight"
            onClick={() =>
              trip.plan.dates
                ? dispatch({ type: "finish-setup" })
                : navigate("/trip", { viewTransition: true })
            }
          >
            <span className="px-[8px]">{trip.plan.dates ? "Skip" : "Cancel"}</span>
          </Button>
        )}
      </div>
      {step && (
        <div aria-hidden="true" className="flex gap-1.5 pb-2">
          {steps.map(({ id }, i) => (
            <span
              key={id}
              className={`h-[4px] flex-1 rounded-full motion-safe:transition-colors motion-safe:duration-500 ${i <= current ? "bg-sun" : "bg-white/25"}`}
            />
          ))}
        </div>
      )}
    </header>
  );
}
