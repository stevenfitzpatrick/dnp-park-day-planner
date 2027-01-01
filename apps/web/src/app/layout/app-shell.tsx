import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
// PROTO stardust
import { StardustMount } from "@/proto/stardust/mounts.tsx";
import { loadStarsPaused, saveStarsPaused } from "@/services/storage.ts";
import { Notices } from "@/shared/components/ui/notices.tsx";
import { focusPageHeading } from "@/shared/utils/focus.ts";
import { Header } from "./header.tsx";
import { tabs } from "./navigation.tsx";
import { SetupHeader } from "./setup-header.tsx";
import { stepsFor } from "./setup-steps.ts";
import { SiteFooter } from "./site-footer.tsx";

export type ShellContext = { isPageLoad: boolean };

const APP_NAME = "Park Day Planner";
const pageTitles = new Map([
  ...tabs.map(({ to, label }): [string, string] => [to, label]),
  ["/sign-in", "Sign in"],
  ["/about", "About"],
]);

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
  const title =
    pageTitles.get(pathname) ?? stepsFor(trip.plan).find(({ path }) => path === pathname)?.title;
  useEffect(() => {
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME;
  }, [title]);
  const isNewPage = key !== loadedKey && pageTitles.has(pathname) && !hash;
  useEffect(() => {
    if (isNewPage && key) focusPageHeading();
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
      <Notices />
      {/* PROTO stardust */}
      {import.meta.env.DEV && <StardustMount />}
      <SiteFooter starsPaused={starsPaused} onToggleStars={toggleStars} />
    </div>
  );
}
