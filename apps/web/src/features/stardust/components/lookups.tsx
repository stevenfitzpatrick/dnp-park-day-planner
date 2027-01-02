import type { StardustMessage } from "@planner/stardust";
import type { ChatAddToolOutputFunction } from "ai";
import { useEffect } from "react";
import { useDayPlan } from "@/features/day-plan/components/day-items.tsx";
import { useMenus } from "@/features/dining/hooks/use-menus.ts";
import { useWhatsNextInput } from "@/features/recommendations/hooks/use-whats-next.ts";
import { useCurrentTime, useToday } from "@/shared/hooks/clock.ts";
import { findAnswer, type Lookup } from "../utils/find-answer.ts";

/** Answers what Stardust asks the planner, once the live feeds have arrived. */
export function Lookups({
  lookups,
  onFound,
}: {
  lookups: Lookup[];
  onFound: ChatAddToolOutputFunction<StardustMessage>;
}) {
  const input = useWhatsNextInput(useCurrentTime());
  const day = useDayPlan(useToday());
  const { isLoading } = useMenus();
  useEffect(() => {
    if (!input || isLoading) return;
    for (const lookup of lookups)
      void onFound({ toolCallId: lookup.toolCallId, ...findAnswer(lookup, { input, day }) });
  }, [lookups, input, day, isLoading, onFound]);
  return null;
}
