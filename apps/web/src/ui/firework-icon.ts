import { createLucideIcon } from "lucide-react";

const rays: [string, string][] = [
  ["up", "M12 8V3"],
  ["up-right", "m14.8 9.2 3.6-3.6"],
  ["right", "M16 12h5"],
  ["down-right", "m14.8 14.8 3.6 3.6"],
  ["down", "M12 16v5"],
  ["down-left", "m9.2 14.8-3.6 3.6"],
  ["left", "M8 12H3"],
  ["up-left", "M9.2 9.2 5.6 5.6"],
];

export const FireworkIcon = createLucideIcon("firework", [
  ...rays.map(([key, d]): ["path", { d: string; key: string }] => ["path", { d, key }]),
  ["circle", { cx: "12", cy: "12", r: "1", key: "centre" }],
]);
