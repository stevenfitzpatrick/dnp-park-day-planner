import { createLucideIcon } from "lucide-react";

const solid = { fill: "currentColor", strokeWidth: "0.8" };

export const FairyCastle = createLucideIcon("fairy-castle", [
  ["path", { ...solid, d: "M12 1 14.8 9H9.2Z", key: "tall-roof" }],
  ["path", { ...solid, d: "M10 9h4v5h-4Z", key: "tall-tower" }],
  ["path", { ...solid, d: "M5.2 5.5 7.7 12.5h-5Z", key: "left-roof" }],
  ["path", { ...solid, d: "M18.8 5.5 21.3 12.5h-5Z", key: "right-roof" }],
  [
    "path",
    {
      ...solid,
      d: "M3.7 12.5h3v2h10.6v-2h3v10h-6v-3a2.3 2.3 0 0 0-4.6 0v3h-6Z",
      key: "walls-and-gate",
    },
  ],
]);
