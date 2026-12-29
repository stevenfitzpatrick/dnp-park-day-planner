import { useLocation } from "react-router";
import { Brand } from "../ui/brand.tsx";
import { setupSteps } from "./setup-steps.ts";

export function SetupHeader() {
  const { pathname } = useLocation();
  const current = setupSteps.findIndex((step) => step.path === pathname);
  const step = setupSteps[current];
  return (
    <header
      className={`gutter top-0 z-10 bg-night pt-[env(safe-area-inset-top)] text-white ${step ? "setup-bar tall:sticky" : ""}`}
    >
      <div className="grid items-center *:[grid-area:1/1]">
        <Brand />
        {step && (
          <p
            aria-hidden="true"
            className="setup-bar-step pointer-events-none min-w-0 py-2 pl-[40px] leading-tight"
          >
            <span className="block text-sm">
              Step {current + 1} of {setupSteps.length}
            </span>
            <span className="block truncate font-bold text-lg">{step.title}</span>
          </p>
        )}
      </div>
      {step && (
        <div aria-hidden="true" className="flex gap-1.5 pb-2">
          {setupSteps.map(({ id }, i) => (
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
