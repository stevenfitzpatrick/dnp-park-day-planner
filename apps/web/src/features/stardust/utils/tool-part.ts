import type { StardustMessage, ToolName } from "@planner/stardust";

type Part = StardustMessage["parts"][number];
export type ToolPart = Extract<Part, { type: `tool-${ToolName}` }>;

export const isToolPart = (part: Part): part is ToolPart => part.type.startsWith("tool-");
