import { formatDay, formatParisTime, minutesBetween } from "@planner/planning-engine";
import { CalendarDays, Compass, FlaskConical, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";
import frenchFlag from "../assets/french-flag.svg";
import { useCurrentTime } from "../state/clock.ts";
import { loadStarsPaused, saveStarsPaused } from "../state/storage.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Brand } from "../ui/brand.tsx";
import { formatDuration } from "../ui/format.ts";
import { SiteFooter } from "../ui/site-footer.tsx";
import { ThemeToggle } from "../ui/theme-toggle.tsx";
import { LiveWeather } from "./live-weather.tsx";
import { SetupHeader } from "./setup-header.tsx";
import { FIRST_LOAD, type ShellContext } from "./welcome.tsx";

const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/trip", label: "Trip", icon: Users },
  { to: "/playground", label: "Playground", icon: FlaskConical },
];

export function Shell() {
  const { pathname, key } = useLocation();
  const [loadedKey] = useState(key);
  const [starsPaused, setStarsPaused] = useState(loadStarsPaused);
  const toggleStars = () => {
    setStarsPaused(!starsPaused);
    saveStarsPaused(!starsPaused);
  };
  const { trip } = useTrip();
  const settingUp = trip.stage === "setup";
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page starts at the top
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would call as a cleanup.
    window.scrollTo(0, 0);
  }, [pathname]);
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
      <SiteFooter starsPaused={starsPaused} onToggleStars={toggleStars} />
    </div>
  );
}

function Header({ still }: { still: boolean }) {
  return (
    <header className="gutter tall:sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 bg-night pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white desk:block desk:p-0">
      <div className="desk:gutter contents desk:flex desk:flex-wrap desk:items-center desk:gap-x-8">
        <div className="hidden desk:block">
          <Brand />
        </div>
        <MainNav />
        <div className="contents desk:ml-auto desk:flex desk:flex-wrap desk:items-center desk:gap-x-6">
          <ParisTime />
          <div className="-mr-[11px] flex items-center gap-1 desk:gap-3">
            <LiveWeather />
            <ThemeToggle still={still} />
          </div>
        </div>
      </div>
      <div className="desk:gutter contents desk:flex desk:flex-wrap desk:items-center desk:gap-x-8 desk:pb-2 desk:text-sm">
        <span aria-hidden="true" className="order-1 h-1 w-full desk:hidden" />
        <PlannerMoment />
        <NextBooking />
      </div>
    </header>
  );
}

function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-line border-t bg-surface pb-[env(safe-area-inset-bottom)] desk:static desk:border-0 desk:bg-transparent desk:pb-0"
    >
      <ul className="mx-auto flex max-w-xl flex-wrap desk:mx-0 desk:gap-x-1">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-max flex-1 desk:flex-none">
            <NavLink
              to={to}
              className="flex min-h-[64px] flex-col items-center justify-center gap-1 text-muted text-xs aria-[current=page]:font-bold aria-[current=page]:text-accent desk:min-h-[44px] desk:rounded-full desk:border desk:border-transparent desk:px-4 desk:text-base desk:text-white desk:focus-visible:outline-sun desk:hover:bg-white/10 desk:aria-[current=page]:border-white/60 desk:aria-[current=page]:bg-white/15 desk:aria-[current=page]:text-white"
            >
              <Icon aria-hidden="true" size={22} className="desk:hidden" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PlannerMoment() {
  const { trip } = useTrip();
  const time = formatParisTime(trip.now);
  return (
    <div className="order-3 flex flex-col items-end gap-1 text-xs desk:order-none desk:flex-row desk:items-center desk:gap-3">
      <span className="rounded-full bg-sun px-2.5 py-1 font-bold text-on-sun">
        Sample data, not live
      </span>
      <span className="tabular-nums desk:text-sm">
        {trip.stage === "own" ? `Plan: ${formatDay(trip.day)}, ${time}` : `Sample day, ${time}`}
      </span>
    </div>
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
        <time dateTime={now} className="font-bold tabular-nums">
          {formatParisTime(now)}
        </time>
      </span>
    </span>
  );
}

function NextBooking() {
  const { snapshot, recommendation } = useTrip();
  const next = recommendation.nextBooking;
  const minutes = next ? minutesBetween(snapshot.now, next.commitment.startsAt) : 0;
  return (
    <p className="order-2 min-w-0 flex-1 basis-32 desk:order-none desk:flex desk:flex-none desk:basis-auto desk:flex-wrap desk:gap-x-8">
      {next ? (
        <>
          <span>
            Next: <strong>{next.commitment.title}</strong> at{" "}
            {formatParisTime(next.commitment.startsAt)},{" "}
            <span className="whitespace-nowrap">
              {minutes >= 0 ? `in ${formatDuration(minutes)}` : `${formatDuration(-minutes)} ago`}
            </span>
          </span>
          {next.leaveBy && (
            <strong className="block text-sm text-sun">
              Leave here by {formatParisTime(next.leaveBy)}
            </strong>
          )}
        </>
      ) : snapshot.commitments.length > 0 ? (
        "No more bookings today"
      ) : (
        "Nothing booked for this day"
      )}
    </p>
  );
}
