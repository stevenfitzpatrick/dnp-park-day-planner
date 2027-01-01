import { useWhatsNext } from "@/features/recommendations/hooks/use-whats-next.ts";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { ideaFrom } from "../utils/find-answer.ts";
import { IdeaCard } from "./idea-card.tsx";

/** What the planner says by itself, for when the model can't be used. */
export function PlannerAnswer() {
  const { next, isChecking } = useWhatsNext(useCurrentTime());
  if (isChecking) return <p className="text-muted">Checking the parks…</p>;
  if (!next) return <p>The park hours and live queues aren’t known right now.</p>;
  const idea = next.result.stage === "suggestion" ? ideaFrom(next.result) : null;
  return (
    <>
      <p className="leading-relaxed">
        <strong>{next.headline}.</strong> {next.body}
      </p>
      {idea && <IdeaCard idea={idea} />}
    </>
  );
}
