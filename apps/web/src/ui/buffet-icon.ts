import { createLucideIcon } from "lucide-react";

export const BuffetDish = createLucideIcon("buffet-dish", [
  ["path", { d: "M12 4V2.5", key: "handle" }],
  ["path", { d: "M4 12a8 8 0 0 1 16 0", key: "lid" }],
  ["path", { d: "M2 12h20", key: "rim" }],
  ["path", { d: "M4 12v2.5A1.5 1.5 0 0 0 5.5 16h13a1.5 1.5 0 0 0 1.5-1.5V12", key: "tray" }],
  ["path", { d: "M5.5 16 4 21.5", key: "left-leg" }],
  ["path", { d: "m18.5 16 1.5 5.5", key: "right-leg" }],
  [
    "path",
    { d: "M12 18.5c1 1 1.5 1.5 1.5 2.3a1.5 1.5 0 0 1-3 0c0-.8.5-1.3 1.5-2.3", key: "flame" },
  ],
]);
