import { formatParisTime } from "@planner/planning-engine";
import { LogIn, UserRound } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import frenchFlag from "../assets/french-flag.svg";
import { useCurrentTime } from "../state/clock.ts";
import { type HeaderTrial, headerTrial, icons, layouts, people } from "../state/header-trial.ts";
import { DetailsPopover, IconButton, ToggleChoice } from "../ui/controls.tsx";
import { ThemeToggle } from "../ui/theme-toggle.tsx";
import { HeaderAccount } from "./account.tsx";
import { ComingUp } from "./coming-up.tsx";
import { LiveWeather } from "./live-weather.tsx";

export const useHeaderTrial = () =>
  useSyncExternalStore(headerTrial.subscribe, headerTrial.current);

export function HeaderTrialPicker({ trial }: { trial: HeaderTrial }) {
  return (
    <aside
      aria-label="Try a header"
      className="fixed bottom-[calc(104px+env(safe-area-inset-bottom))] left-3 z-20 desk:bottom-3"
    >
      <DetailsPopover
        title="Try a header"
        triggerClass="min-h-[44px] rounded-full border border-field bg-surface px-4 font-semibold text-ink shadow-lg"
        trigger={`Header ${trial.layout}, sign in ${trial.icon}`}
      >
        <div className="space-y-3">
          <ToggleChoice
            label="Phone header"
            showLabel
            options={layouts}
            value={trial.layout}
            onChange={(layout) => headerTrial.choose({ layout })}
          />
          <ToggleChoice
            label="Sign-in button"
            showLabel
            options={icons}
            value={trial.icon}
            onChange={(icon) => headerTrial.choose({ icon })}
          />
          <ToggleChoice
            label="Show it"
            showLabel
            options={people}
            value={trial.person}
            onChange={(person) => headerTrial.choose({ person })}
          />
        </div>
      </DetailsPopover>
    </aside>
  );
}

export function TrialAccountButton({
  trial,
  onPress,
}: {
  trial: HeaderTrial;
  onPress: () => void;
}) {
  if (trial.person === "in")
    return (
      <IconButton label="Your account" variant="ring" onPress={onPress}>
        <span className="font-bold">A</span>
      </IconButton>
    );
  const looks: Record<Exclude<HeaderTrial["icon"], "words">, ReactNode> = {
    A: <UserRound aria-hidden="true" size={22} />,
    B: <UserRound aria-hidden="true" size={20} />,
    C: <UserRound aria-hidden="true" size={22} />,
    D: <LogIn aria-hidden="true" size={22} />,
    E: (
      <span className="grid justify-items-center gap-0.5">
        <UserRound aria-hidden="true" size={20} />
        <span className="whitespace-nowrap font-semibold text-xs leading-none">Sign in</span>
      </span>
    ),
  };
  if (trial.icon === "words") return null;
  return (
    <IconButton
      label="Sign in"
      variant={trial.icon === "B" ? "ring" : trial.icon === "C" ? "gold" : "onNight"}
      onPress={onPress}
    >
      {looks[trial.icon]}
    </IconButton>
  );
}

const Logo = ({ size }: { size: number }) => (
  <img src="/favicon.svg" alt="" width={size} height={size} className="shrink-0" />
);

function Clock({ words = false }: { words?: boolean }) {
  const now = useCurrentTime();
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-sm">
      <img
        src={frenchFlag}
        alt=""
        width={20}
        height={14}
        className="rounded-[3px] border border-white/80"
      />
      <span>
        <span className={words ? "" : "sr-only"}>Paris time </span>
        <time dateTime={now} className="clock-face font-bold">
          {formatParisTime(now)}
        </time>
      </span>
    </span>
  );
}

export function PhoneHeaderTrial({ trial, still }: { trial: HeaderTrial; still: boolean }) {
  const { layout } = trial;
  const buttons = (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      <ThemeToggle still={still} />
      <HeaderAccount />
    </div>
  );
  const name = (
    <span className="whitespace-nowrap font-bold text-lg leading-tight">Park Day Planner</span>
  );
  if (layout === "2")
    return (
      <div className="w-full desk:hidden">
        <div className="flex items-center gap-2.5">
          <Logo size={40} />
          <div className="min-w-0">
            {name}
            <div className="-my-[10px] flex items-center gap-2 text-sm [&_strong]:whitespace-nowrap">
              <Clock />
              <LiveWeather />
            </div>
          </div>
          {buttons}
        </div>
        <ComingUp />
      </div>
    );
  if (layout === "3")
    return (
      <div className="w-full desk:hidden">
        <div className="flex items-center gap-2">
          <Logo size={36} />
          <Clock />
          <div className="ml-auto">
            <LiveWeather />
          </div>
          <div className="flex shrink-0 items-center">{buttons}</div>
        </div>
        <ComingUp />
      </div>
    );
  return (
    <div className="w-full desk:hidden">
      <div className="flex items-center gap-2">
        <Logo size={32} />
        {name}
        {buttons}
      </div>
      {layout === "1" && (
        <div className="flex items-center justify-between gap-2 [&_.flex-wrap]:w-auto [&_.flex-wrap]:flex-nowrap [&_.flex-wrap]:gap-2.5 [&_.flex-wrap]:pt-0 [&_.flex-wrap_button]:bg-transparent [&_.flex-wrap_button]:px-0">
          <Clock />
          <LiveWeather short />
          <ComingUp />
        </div>
      )}
      {layout === "4" && (
        <>
          <div className="flex items-center justify-between">
            <Clock words />
            <LiveWeather />
          </div>
          <ComingUp />
        </>
      )}
      {layout === "5" && (
        <div className="-mx-[16px] flex items-center gap-1.5 overflow-x-auto px-[16px] pt-1 [&_.flex-wrap]:w-auto [&_.flex-wrap]:flex-nowrap [&_.flex-wrap]:pt-0">
          <span className="flex min-h-[44px] items-center rounded-full bg-white/12 px-[11px]">
            <Clock />
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-full bg-white/12 px-[11px]">
            <LiveWeather />
          </span>
          <ComingUp />
        </div>
      )}
    </div>
  );
}
