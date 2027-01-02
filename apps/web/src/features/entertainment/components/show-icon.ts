import { createLucideIcon } from "lucide-react";

export const ShowIcon = createLucideIcon("show", [
  ["path", { d: "M2 3h20", key: "rail" }],
  ["path", { d: "M4 3v18", key: "left-edge" }],
  ["path", { d: "M20 3v18", key: "right-edge" }],
  ["path", { d: "M4 13c4-1 6-5 6-10", key: "left-curtain" }],
  ["path", { d: "M20 13c-4-1-6-5-6-10", key: "right-curtain" }],
  [
    "path",
    {
      d: "M12 11.5c.5 2.7 1.3 3.5 4 4-2.7.5-3.5 1.3-4 4-.5-2.7-1.3-3.5-4-4 2.7-.5 3.5-1.3 4-4Z",
      key: "sparkle",
    },
  ],
]);
