import { formatParisTime } from "@planner/planning-engine";
import { CalendarDays, Compass, FerrisWheel, Users } from "lucide-react";
import { Fragment, lazy, Suspense, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import frenchFlag from "../assets/french-flag.svg";
import { useCurrentTime, useToday } from "../state/clock.ts";
import { useScrolled } from "../state/scrolled.ts";
import { loadStarsPaused, saveStarsPaused } from "../state/storage.ts";
import { openTabBar, useTabBarShrunk } from "../state/tab-bar.ts";
import { useTrip } from "../state/trip-context.tsx";
import { isTryOut, useLook } from "../try-agent/settings.ts";
import { Brand } from "../ui/brand.tsx";
import { Notices, TabBarAdd } from "../ui/controls.tsx";
import { focusPageHeading } from "../ui/focus.ts";
import { publishHeight } from "../ui/publish-height.ts";
import { SiteFooter } from "../ui/site-footer.tsx";
import { ThemeToggle } from "../ui/theme-toggle.tsx";
import { HeaderAccount } from "./account.tsx";
import { ComingUp } from "./coming-up.tsx";
import { LiveWeather } from "./live-weather.tsx";
import { QuickAdd } from "./quick-add.tsx";
import { SetupHeader } from "./setup-header.tsx";
import { setupSteps } from "./setup-steps.ts";
import type { ShellContext } from "./welcome.tsx";

const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/rides", label: "Rides", icon: FerrisWheel },
  { to: "/trip", label: "Trip", icon: Users },
];

const ADD_AFTER = "/today";

const APP_NAME = "Park Day Planner";
const pageTitles = new Map([
  ...tabs.map(({ to, label }): [string, string] => [to, label]),
  ["/sign-in", "Sign in"],
  ["/about", "About"],
]);

const TryOutBar = lazy(async () => ({
  default: (await import("../try-agent/try-out-bar.tsx")).TryOutBar,
}));
const TalkToIt = lazy(async () => ({
  default: (await import("../try-agent/talk.tsx")).TalkToIt,
}));

export function Shell() {
  const { pathname, hash, key } = useLocation();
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
  const isNewPage = key !== loadedKey && pageTitles.has(pathname) && !hash;
  useEffect(() => {
    if (isNewPage && key) focusPageHeading();
  }, [isNewPage, key]);
  const look = useLook();
  return (
    <div
      data-stars={starsPaused ? "paused" : "moving"}
      className={`shell flex min-h-dvh flex-col ${look === "3" ? "[--beside:76px]" : ""}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      {isTryOut && (
        <Suspense>
          <TryOutBar />
        </Suspense>
      )}
      {settingUp ? <SetupHeader still={starsPaused} /> : <Header still={starsPaused} />}
      <main id="main" tabIndex={-1} className="relative isolate flex-1 outline-none">
        <Outlet context={{ isPageLoad: key === loadedKey } satisfies ShellContext} />
      </main>
      {look === "3" && (
        <Suspense>
          <TalkToIt />
        </Suspense>
      )}
      <Notices />
      <SiteFooter starsPaused={starsPaused} onToggleStars={toggleStars} />
    </div>
  );
}

const publishHeaderHeight = publishHeight("--header-height");

function Header({ still }: { still: boolean }) {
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
        <div className="contents desk:flex desk:basis-full desk:flex-wrap desk:items-center desk:justify-end desk:gap-x-3 one-row:ml-auto one-row:basis-auto one-row:gap-x-2">
          <ComingUp />
          <div className="folding-row order-3 flex min-h-[44px] w-full items-center justify-between gap-3 desk:order-none desk:w-auto">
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

function MainNav() {
  const shrunk = useTabBarShrunk();
  const { pathname } = useLocation();
  const today = useToday();
  const [isAdding, setAdding] = useState(false);
  return (
    <nav aria-label="Main" data-shrunk={shrunk} className="tab-bar">
      <ul className="flex flex-wrap">
        {tabs.map(({ to, label, icon: Icon }) => (
          <Fragment key={to}>
            <li className="min-w-max flex-1 desk:flex-none">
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
            {to === ADD_AFTER && (
              <li className="add desk:hidden">
                <TabBarAdd onPress={() => setAdding(true)} />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
      <QuickAdd day={today} open={isAdding} onOpenChange={setAdding} />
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
        Paris time{" "}
        <time dateTime={now} className="clock-face font-bold">
          {formatParisTime(now)}
        </time>
      </span>
    </span>
  );
}
