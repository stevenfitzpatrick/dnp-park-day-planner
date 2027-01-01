import { rideFilters } from "@/features/rides/utils/ride-filters.ts";
import { FilterPanel } from "@/shared/components/ui/filter.tsx";
import { SwitchField } from "@/shared/components/ui/switch-field.tsx";
import type { Filtering } from "../types.ts";

export function RideFilters({ filtering: { chosen, rides, choose } }: { filtering: Filtering }) {
  return (
    <FilterPanel>
      <div className="mt-2 mb-3 grid gap-x-10 rounded-2xl bg-paper px-4 py-2 desk:grid-cols-2">
        {rideFilters.map(({ id, name, accepts }) => (
          <SwitchField
            key={id}
            label={rides.length > 0 ? `${name} (${rides.filter(accepts).length})` : name}
            checked={chosen.includes(id)}
            onChange={(isOn) => choose(id, isOn)}
          />
        ))}
      </div>
    </FilterPanel>
  );
}
