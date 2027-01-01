import { LangfuseSpanProcessor } from "@langfuse/otel";
import { setLangfuseTracerProvider, startObservation } from "@langfuse/tracing";
import { BasicTracerProvider } from "@opentelemetry/sdk-trace-base";

/** Deliberately has no place for what someone typed, what they were told, or who they are. */
export type AnswerRecord = {
  model: string;
  tools: string[];
  endedBy: string;
  startedAt: Date;
  tokens: { input: number; output: number };
  costUsd: number | null;
};
export type Recorder = (record: AnswerRecord) => Promise<void>;

export type LangfuseKeys = { publicKey: string; secretKey: string; baseUrl?: string | undefined };

export function recordInLangfuse({ publicKey, secretKey, baseUrl }: LangfuseKeys): Recorder {
  const processor = new LangfuseSpanProcessor({
    publicKey,
    secretKey,
    ...(baseUrl && { baseUrl }),
    exportMode: "immediate",
    mediaUploadEnabled: false,
  });
  setLangfuseTracerProvider(new BasicTracerProvider({ spanProcessors: [processor] }));
  return async ({ model, tools, endedBy, startedAt, tokens, costUsd }) => {
    startObservation(
      "stardust-answer",
      {
        model,
        metadata: { tools, endedBy },
        usageDetails: tokens,
        ...(costUsd !== null && { costDetails: { total: costUsd } }),
        ...(endedBy === "error" && { level: "ERROR" }),
      },
      { asType: "generation", startTime: startedAt },
    ).end();
    await processor.forceFlush();
  };
}
