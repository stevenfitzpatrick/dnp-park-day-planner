import { Sparkles, Ticket } from "lucide-react";
import { TicketChoice } from "@/shared/components/ui/toggle.tsx";
import { parkTickets } from "./park-tickets.ts";

export const BOTH_PARKS = "both";

export function ParkFilter({
  parks,
  value,
  onChange,
  namesOnlyWhenNarrow,
}: {
  parks: readonly { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
  namesOnlyWhenNarrow?: boolean;
}) {
  return (
    <TicketChoice
      label="Park"
      options={[
        { id: BOTH_PARKS, name: "Both parks", icon: Sparkles },
        ...parks.map(({ id, name }) => ({
          id,
          ...(parkTickets.get(id) ?? { name, icon: Ticket }),
        })),
      ]}
      value={value}
      onChange={onChange}
      {...(namesOnlyWhenNarrow && { namesOnlyWhenNarrow })}
    />
  );
}
