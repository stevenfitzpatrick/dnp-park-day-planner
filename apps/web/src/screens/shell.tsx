import { formatParisTime, minutesBetween } from "@planner/planning-engine";
import { CalendarDays, Compass, FlaskConical, Users } from "lucide-react";
import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useTrip } from "../state/trip-context.tsx";
import { formatDuration } from "../ui/format.ts";
import { SiteFooter } from "../ui/site-footer.tsx";

const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/trip", label: "Trip", icon: Users },
  { to: "/playground", label: "Playground", icon: FlaskConical },
];

export function Shell() {
  const { pathname } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page starts at the top
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would call as a cleanup.
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <NextBookingBar />
      <main id="main" tabIndex={-1} className="flex-1 space-y-4 px-[16px] pt-4 pb-8 outline-none">
        <Outlet />
      </main>
      <SiteFooter />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-line border-t bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto flex max-w-xl flex-wrap">
          {tabs.map(({ to, label, icon: Icon }) => (
            <li key={to} className="min-w-max flex-1">
              <NavLink
                to={to}
                className="flex min-h-[64px] flex-col items-center justify-center gap-1 text-muted text-xs aria-[current=page]:font-bold aria-[current=page]:text-accent"
              >
                <Icon aria-hidden="true" size={22} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function NextBookingBar() {
  const { snapshot, recommendation } = useTrip();
  const next = recommendation.nextBooking;
  const minutes = next ? minutesBetween(snapshot.now, next.commitment.startsAt) : 0;
  return (
    <header className="tall:sticky top-0 z-10 bg-night px-[16px] pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span>
          Paris time <strong className="tabular-nums">{formatParisTime(snapshot.now)}</strong>
        </span>
        <span className="rounded-full bg-sun px-2.5 py-1 font-bold text-night">
          Sample data, not live
        </span>
      </div>
      <p className="mt-1">
        {next ? (
          <>
            Next: <strong>{next.commitment.title}</strong> at{" "}
            {formatParisTime(next.commitment.startsAt)},{" "}
            {minutes >= 0 ? `in ${formatDuration(minutes)}` : `${formatDuration(-minutes)} ago`}
            {next.leaveBy && (
              <span className="block text-sm">Leave here by {formatParisTime(next.leaveBy)}</span>
            )}
          </>
        ) : (
          "No more bookings today"
        )}
      </p>
    </header>
  );
}
