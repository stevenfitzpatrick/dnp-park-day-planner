import { z } from "zod";
import { rideFilters } from "../utils/ride-filters.ts";

const KEY = "park-day-planner:rides-view";

const viewSchema = z.object({
  parkId: z.string().nullable(),
  filters: z.array(z.enum(rideFilters.map(({ id }) => id))),
});
export type RidesView = z.infer<typeof viewSchema>;

const everything: RidesView = { parkId: null, filters: [] };

/** Kept for this visit only, so an old filter never hides rides on another day. */
export function loadRidesView(): RidesView {
  try {
    const saved = viewSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? "null"));
    return saved.success ? saved.data : everything;
  } catch {
    return everything;
  }
}

export function saveRidesView(view: RidesView): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(view));
  } catch {
    return;
  }
}
