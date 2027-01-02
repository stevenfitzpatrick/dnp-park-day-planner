import { Flag, Utensils } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { jumpToSection } from "@/shared/hooks/section-in-view.ts";

export type Part = "shows" | "restaurants";

export const parts: Part[] = ["shows", "restaurants"];

export const partLooks = {
  shows: { name: "Shows", icon: Flag },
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
  const jump = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(history.state, "", `#${part}`);
    jumpToSection(part);
  };
  return (
    <a
      href={`#${part}`}
      aria-current={isCurrent ? "location" : undefined}
      onClick={jump}
      className={`flex items-center text-accent aria-[current=location]:bg-accent aria-[current=location]:bg-linear-to-r aria-[current=location]:from-accent aria-[current=location]:to-accent-end aria-[current=location]:text-on-accent aria-[current=location]:ring-on-fill forced-colors:aria-[current=location]:underline ${className}`}
    >
      {children}
    </a>
  );
}
