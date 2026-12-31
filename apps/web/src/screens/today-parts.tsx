import { CalendarCheck, Flag, Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { jumpToSection } from "../state/section-in-view.ts";

export type Part = "shows" | "bookings" | "restaurants";

export const partLooks = {
  shows: { name: "Shows", icon: Flag },
  bookings: { name: "Your bookings", icon: CalendarCheck },
  restaurants: { name: "Restaurants", icon: Utensils },
};

export function PartLink({
  part,
  isCurrent,
  className,
  children,
}: {
  part: Part;
  isCurrent: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${part}`}
      aria-current={isCurrent ? "location" : undefined}
      onClick={(event) => {
        event.preventDefault();
        jumpToSection(part);
      }}
      className={`flex items-center text-accent aria-[current=location]:bg-accent aria-[current=location]:bg-linear-to-r aria-[current=location]:from-accent aria-[current=location]:to-accent-end aria-[current=location]:text-on-accent aria-[current=location]:ring-on-fill forced-colors:aria-[current=location]:underline ${className}`}
    >
      {children}
    </a>
  );
}
