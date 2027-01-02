import { CalendarDays, Compass, FerrisWheel, Plus, Users } from "lucide-react";
import { Fragment, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { QuickAdd } from "@/features/day-plan/components/quick-add.tsx";
import { OpenStardust } from "@/features/stardust/components/open-stardust.tsx";
import { BrightButton } from "@/shared/components/ui/button.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { openTabBar, useTabBarShrunk } from "../state/tab-bar.ts";

export const tabs = [
  { to: "/app", label: "Now", icon: Compass },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/rides", label: "Rides", icon: FerrisWheel },
  { to: "/trip", label: "Trip", icon: Users },
];

const MAIN_BUTTON_AFTER = "/today";

export function MainNav() {
  const shrunk = useTabBarShrunk();
  const { pathname } = useLocation();
  const { account } = useRememberedAccount();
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
            {to === MAIN_BUTTON_AFTER && (
              <li className="main-button desk:hidden">
                {account ? <OpenStardust place="tabBar" /> : <AddToDay />}
              </li>
            )}
          </Fragment>
        ))}
      </ul>
    </nav>
  );
}

/** Stardust's place while nobody is signed in. */
function AddToDay() {
  const today = useToday();
  const [isAdding, setAdding] = useState(false);
  return (
    <>
      <BrightButton label="Add to your day" place="tabBar" onPress={() => setAdding(true)}>
        <Plus aria-hidden="true" size={26} strokeWidth={2.4} />
      </BrightButton>
      <QuickAdd day={today} open={isAdding} onOpenChange={setAdding} />
    </>
  );
}
