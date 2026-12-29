import { formatParisTime } from "@planner/planning-engine";
import { CalendarDays, Compass, FerrisWheel, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";
import frenchFlag from "../assets/french-flag.svg";
import { useCurrentTime } from "../state/clock.ts";
import { hasPreview, isTryingLooks, useMenuLook, useScrolled } from "../state/menu-look.ts";
import { loadStarsPaused, saveStarsPaused } from "../state/storage.ts";
import { openTabBar, useTabBarShrunk } from "../state/tab-bar.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Brand } from "../ui/brand.tsx";
import { PreviewedLink } from "../ui/controls.tsx";
import { SiteFooter } from "../ui/site-footer.tsx";
import { ThemeToggle } from "../ui/theme-toggle.tsx";
import { ComingUp } from "./coming-up.tsx";
import { LiveWeather } from "./live-weather.tsx";
import { MenuLookBar } from "./menu-look-bar.tsx";
import { MenuPreview } from "./menu-preview.tsx";
import { SetupHeader } from "./setup-header.tsx";
import { setupSteps } from "./setup-steps.ts";
import { FIRST_LOAD, FROM_SETUP, type ShellContext } from "./welcome.tsx";

const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/rides", label: "Rides", icon: FerrisWheel },
  { to: "/trip", label: "Trip", icon: Users },
];

const APP_NAME = "Park Day Planner";
const pageTitles = new Map([
  ...tabs.map(({ to, label }): [string, string] => [to, label]),
  ["/about", "About"],
]);

export function Shell() {
  const { pathname, key, state } = useLocation();
  const [loadedKey] = useState(key);
  const [starsPaused, setStarsPaused] = useState(loadStarsPaused);
  const toggleStars = () => {
    setStarsPaused(!starsPaused);
    saveStarsPaused(!starsPaused);
  };
  const { trip } = useTrip();
  const settingUp = trip.stage === "setup";
  const title = pageTitles.get(pathname) ?? setupSteps.find(({ path }) => path === pathname)?.title;
  useEffect(() => {
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME;
  }, [title]);
  const isNewPage = key !== loadedKey && pageTitles.has(pathname) && state !== FROM_SETUP;
  useEffect(() => {
    if (isNewPage && key)
      document.querySelector<HTMLElement>("#main h1")?.focus({ preventScroll: true });
  }, [isNewPage, key]);
  if (settingUp && !pathname.startsWith("/welcome") && pathname !== "/about")
    return <Navigate to="/welcome" replace state={key === "default" ? FIRST_LOAD : null} />;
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
      {isTryingLooks && !settingUp && <MenuLookBar />}
      <SiteFooter starsPaused={starsPaused} onToggleStars={toggleStars} />
    </div>
  );
}

function Header({ still }: { still: boolean }) {
  const look = useMenuLook();
  const scrolled = useScrolled();
  return (
    <header
      data-look={look}
      data-scrolled={scrolled}
      className="gutter header-edge tall:sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 bg-night pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white desk:block desk:p-0"
    >
      <div className="desk:gutter contents desk:flex desk:flex-wrap desk:items-center desk:gap-x-5">
        <div className="hidden desk:block">
          <Brand />
        </div>
        <MainNav />
        <div className="contents desk:flex desk:basis-full desk:flex-wrap desk:items-center desk:justify-end desk:gap-x-3 one-row:ml-auto one-row:basis-auto">
          <ComingUp />
          <ParisTime />
          <div className="-mr-[11px] flex flex-1 basis-36 items-center justify-end gap-1 desk:flex-none desk:basis-auto desk:gap-2">
            <LiveWeather />
            <ThemeToggle still={still} />
          </div>
        </div>
      </div>
    </header>
  );
}

function MainNav() {
  const shrunk = useTabBarShrunk();
  const { pathname } = useLocation();
  const previewed = hasPreview(useMenuLook());
  return (
    <nav aria-label="Main" data-shrunk={shrunk} className="tab-bar">
      <ul className="flex flex-wrap desk:gap-x-1">
        {tabs.map(({ to, label, icon: Icon }) => {
          const link = (
            <NavLink
              to={to}
              viewTransition
              onClick={(event) => {
                if (!shrunk || to !== pathname) return;
                event.preventDefault();
                openTabBar();
              }}
              className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-full text-ink text-xs aria-[current=page]:font-bold aria-[current=page]:text-accent desk:min-h-[44px] desk:border desk:border-transparent desk:px-3 desk:text-base desk:text-white desk:focus-visible:outline-sun desk:hover:bg-white/10 desk:aria-[current=page]:border-white/60 desk:aria-[current=page]:bg-white/15 desk:aria-[current=page]:text-white"
            >
              <Icon aria-hidden="true" size={22} className="desk:hidden" />
              <span
                data-label={label}
                className="grid justify-items-center after:invisible after:h-0 after:overflow-hidden after:font-bold after:content-[attr(data-label)]"
              >
                {label}
              </span>
            </NavLink>
          );
          return (
            <li key={to} className="min-w-max flex-1 desk:flex-none">
              {previewed ? <PreviewedLink to={to} link={link} /> : link}
            </li>
          );
        })}
      </ul>
      {previewed && <MenuPreview />}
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
