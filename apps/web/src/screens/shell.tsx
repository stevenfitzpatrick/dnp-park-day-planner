import { formatParisTime, minutesBetween } from "@planner/planning-engine";
import { CalendarDays, Compass, FlaskConical, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router";
import { loadStarsPaused, saveStarsPaused } from "../state/storage.ts";
import { useTrip } from "../state/trip-context.tsx";
import { formatDuration } from "../ui/format.ts";
import { SiteFooter } from "../ui/site-footer.tsx";
import { FIRST_LOAD } from "./welcome.tsx";

const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/trip", label: "Trip", icon: Users },
  { to: "/playground", label: "Playground", icon: FlaskConical },
];

export function Shell() {
  const { pathname, key } = useLocation();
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
    <div data-stars={starsPaused ? "paused" : "moving"} className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      {settingUp ? <SetupHeader /> : <Header />}
      <main id="main" tabIndex={-1} className="relative isolate flex-1 outline-none">
        <Outlet />
      </main>
      <SiteFooter starsPaused={starsPaused} onToggleStars={toggleStars} />
    </div>
  );
}

function SetupHeader() {
  return (
    <header className="gutter bg-night pt-[env(safe-area-inset-top)] text-white">
      <Brand />
    </header>
  );
}

function Brand() {
  return (
    <Link
      to="/app"
      className="inline-flex min-h-[64px] items-center gap-2 font-bold text-lg focus-visible:outline-sun"
    >
      <img src="/favicon.svg" alt="" width={32} height={32} />
      Park Day Planner
    </Link>
  );
}

function Header() {
  return (
    <header className="gutter tall:sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 bg-night pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white desk:block desk:p-0">
      <div className="desk:gutter contents desk:flex desk:flex-wrap desk:items-center desk:gap-x-8">
        <div className="hidden desk:block">
          <Brand />
        </div>
        <MainNav />
        <span className="order-1 rounded-full bg-sun px-2.5 py-1 font-bold text-on-sun text-xs desk:order-none desk:ml-auto">
          Sample data, not live
        </span>
      </div>
      <NextBooking />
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

function NextBooking() {
  const { snapshot, recommendation } = useTrip();
  const next = recommendation.nextBooking;
  const minutes = next ? minutesBetween(snapshot.now, next.commitment.startsAt) : 0;
  return (
    <div className="desk:gutter contents desk:flex desk:flex-wrap desk:gap-x-8 desk:pb-2 desk:text-sm">
      <span className="text-xs desk:text-sm">
        Paris time <strong className="tabular-nums">{formatParisTime(snapshot.now)}</strong>
      </span>
      <p className="order-2 mt-1 w-full desk:order-none desk:mt-0 desk:flex desk:w-auto desk:flex-wrap desk:gap-x-8">
        {next ? (
          <>
            <span>
              Next: <strong>{next.commitment.title}</strong> at{" "}
              {formatParisTime(next.commitment.startsAt)},{" "}
              {minutes >= 0 ? `in ${formatDuration(minutes)}` : `${formatDuration(-minutes)} ago`}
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
    </div>
  );
}
