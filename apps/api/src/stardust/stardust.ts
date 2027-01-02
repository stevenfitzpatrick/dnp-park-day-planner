import { createGateway, type LanguageModel } from "ai";
import type { Config } from "../config.ts";
import { type Recorder, recordInLangfuse } from "./recording.ts";

export type Stardust = { model: LanguageModel; record: Recorder };

const recordNothing: Recorder = async () => {};

/** Null until the gateway key exists, and the app shows the planner's own answer instead. */
export function createStardust({ stardust }: Pick<Config, "stardust">): Stardust | null {
  if (!stardust) return null;
  const { gatewayKey, model, langfuse } = stardust;
  return {
    model: createGateway({ apiKey: gatewayKey })(model),
    record: langfuse ? recordInLangfuse(langfuse) : recordNothing,
  };
}
