import { formatParisTime } from "@planner/planning-engine";
import { CalendarDays, Compass, FerrisWheel, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import frenchFlag from "../assets/french-flag.svg";
import { useCurrentTime } from "../state/clock.ts";
import { useScrolled } from "../state/scrolled.ts";
import { loadStarsPaused, saveStarsPaused } from "../state/storage.ts";
import { openTabBar, useTabBarShrunk } from "../state/tab-bar.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Brand } from "../ui/brand.tsx";
import { SiteFooter } from "../ui/site-footer.tsx";
import { ThemeToggle } from "../ui/theme-toggle.tsx";
import { HeaderAccount } from "./account.tsx";
import { ComingUp } from "./coming-up.tsx";
import { HeaderTrialPicker, PhoneHeaderTrial, useHeaderTrial } from "./header-trial.tsx";
import { LiveWeather } from "./live-weather.tsx";
import { SetupHeader } from "./setup-header.tsx";
import { setupSteps } from "./setup-steps.ts";
import type { ShellContext } from "./welcome.tsx";

const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/rides", label: "Rides", icon: FerrisWheel },
  { to: "/trip", label: "Trip", icon: Users },
];

const APP_NAME = "Park Day Planner";
const pageTitles = new Map([
  ...tabs.map(({ to, label }): [string, string] => [to, label]),
  ["/sign-in", "Sign in"],
  ["/about", "About"],
]);

export function Shell() {
  const { pathname, key } = useLocation();
  const [loadedKey] = useState(key);
  const [starsPaused, setStarsPaused] = useState(loadStarsPaused);
  const toggleStars = () => {
    setStarsPaused(!starsPaused);
    saveStarsPaused(!starsPaused);
  };
  const { trip } = useTrip();
  const settingUp = trip.stage === "setup" && pathname.startsWith("/welcome");
  const title = pageTitles.get(pathname) ?? setupSteps.find(({ path }) => path === pathname)?.title;
  useEffect(() => {
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME;
  }, [title]);
  const isNewPage = key !== loadedKey && pageTitles.has(pathname);
  useEffect(() => {
    if (isNewPage && key)
      document.querySelector<HTMLElement>("#main h1")?.focus({ preventScroll: true });
  }, [isNewPage, key]);
  return (
    <div data-stars={starsPaused ? "paused" : "moving"} className="shell flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      {settingUp ? <SetupHeader still={starsPaused} /> : <Header still={starsPaused} />}
      <main id="main" tabIndex={-1} className="relative isolate flex-1 outline-none">
        <Outlet context={{ isPageLoad: key === loadedKey } satisfies ShellContext} />
      </main>
      <SiteFooter starsPaused={starsPaused} onToggleStars={toggleStars} />
    </div>
  );
}

function Header({ still }: { still: boolean }) {
  const scrolled = useScrolled();
  const trial = useHeaderTrial();
  const isTrying = trial !== null && trial.layout !== "now";
  return (
    <header
      data-scrolled={scrolled}
      className="gutter header-edge menu-header tall:sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 bg-night pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white desk:block desk:p-0"
    >
      {isTrying && <PhoneHeaderTrial trial={trial} still={still} />}
      <div className="desk:gutter contents desk:flex desk:flex-wrap desk:items-center desk:gap-x-5">
        <div className="hidden desk:block">
          <Brand />
        </div>
        <MainNav />
        <div
          className={`${isTrying ? "hidden" : "contents"} desk:flex desk:basis-full desk:flex-wrap desk:items-center desk:justify-end desk:gap-x-3 one-row:ml-auto one-row:basis-auto`}
        >
          <ComingUp />
          <ParisTime />
          <div className="flex flex-1 basis-36 items-center justify-end gap-1 desk:flex-none desk:basis-auto desk:gap-2">
            <LiveWeather />
            <ThemeToggle still={still} />
            <HeaderAccount />
          </div>
        </div>
      </div>
      {trial && <HeaderTrialPicker trial={trial} />}
    </header>
  );
}

function MainNav() {
  const shrunk = useTabBarShrunk();
  const { pathname } = useLocation();
  return (
    <nav aria-label="Main" data-shrunk={shrunk} className="tab-bar">
      <ul className="flex flex-wrap">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-max flex-1 desk:flex-none">
            <NavLink
              to={to}
              viewTransition
              onClick={(event) => {
                if (!shrunk || to !== pathname) return;
                event.preventDefault();
                openTabBar();
              }}
              className="menu-link flex flex-col items-center justify-center gap-0.5 phone:min-h-[54px] phone:rounded-full text-xs phone:text-ink aria-[current=page]:font-bold phone:aria-[current=page]:text-accent desk:text-base desk:focus-visible:outline-sun"
            >
              <Icon aria-hidden="true" size={22} className="desk:hidden" />
              <span
                data-label={label}
                className="grid justify-items-center after:invisible after:h-0 after:overflow-hidden after:font-bold after:content-[attr(data-label)]"
              >
                {label}
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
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
        <span className="max-[399px]:sr-only">Paris time</span>{" "}
        <time dateTime={now} className="clock-face font-bold">
          {formatParisTime(now)}
        </time>
      </span>
    </span>
  );
}
