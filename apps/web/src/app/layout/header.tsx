import { formatParisTime } from "@planner/planning-engine";
import { HeaderAccount } from "@/features/auth/components/account.tsx";
import { LiveWeather } from "@/features/weather/components/live-weather.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { useScrolled } from "@/shared/hooks/use-scrolled.ts";
import { publishHeight } from "@/shared/utils/publish-height.ts";
import frenchFlag from "../../assets/french-flag.svg";
import { Brand } from "./brand.tsx";
import { ComingUp } from "./coming-up.tsx";
import { MainNav } from "./navigation.tsx";
import { ThemeToggle } from "./theme-toggle.tsx";

const publishHeaderHeight = publishHeight("--header-height");

export function Header({ still }: { still: boolean }) {
  const scrolled = useScrolled();
  return (
    <header
      ref={publishHeaderHeight}
      data-scrolled={scrolled}
      className="gutter header-edge menu-header folding-header z-10 flex flex-wrap items-center bg-night pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white desk:block desk:p-0"
    >
      <div className="desk:gutter contents desk:flex desk:flex-wrap desk:items-center desk:gap-x-5 one-row:gap-x-4">
        <div className="folding-top order-1 flex-1 desk:order-none desk:flex-none">
          <Brand compact />
        </div>
        <MainNav />
        <div className="contents desk:flex desk:basis-full desk:flex-wrap desk:items-center desk:justify-end desk:gap-x-3 one-row:ml-auto one-row:basis-auto one-row:gap-x-2 beside-panel:gap-x-1">
          <ComingUp />
          <div className="folding-row order-3 flex min-h-[44px] w-full items-center justify-between gap-3 desk:order-none desk:w-auto beside-panel:gap-2">
            <ParisTime />
            <LiveWeather />
          </div>
          <div className="folding-top order-2 flex min-h-[44px] items-center justify-end gap-1 pl-2 desk:order-none desk:-ml-[4px] desk:gap-2 desk:pl-0">
            <ThemeToggle still={still} />
            <HeaderAccount />
          </div>
        </div>
      </div>
    </header>
  );
}

function ParisTime() {
  const now = useCurrentTime();
  return (
    <span className="flex items-center gap-1.5 text-sm">
      <img
        src={frenchFlag}
        alt=""
        width={20}
        height={14}
        className="rounded-[3px] border border-white/80"
      />
      <span>
        <span className="beside-panel:sr-only">Paris time </span>
        <time dateTime={now} className="clock-face font-bold">
          {formatParisTime(now)}
        </time>
      </span>
    </span>
  );
}
