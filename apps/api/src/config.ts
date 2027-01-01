import { z } from "zod";
import type { LangfuseKeys } from "./stardust/recording.ts";

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

const optionalSetting = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

const DEFAULT_MODEL = "vmc/stardust";

const environmentSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  OWNER_EMAIL: emailSchema,
  APP_URL: z.url().optional(),
  AI_GATEWAY_API_KEY: optionalSetting,
  STARDUST_MODEL: optionalSetting,
  LANGFUSE_PUBLIC_KEY: optionalSetting,
  LANGFUSE_SECRET_KEY: optionalSetting,
  LANGFUSE_BASE_URL: optionalSetting,
  VERCEL_PROJECT_PRODUCTION_URL: z.string().min(1).optional(),
});

export type Config = {
  databaseUrl: string;
  secret: string;
  google: { clientId: string; clientSecret: string };
  ownerEmail: string;
  appUrl: string;
  /** Null until there is a key for the AI gateway. */
  stardust: { gatewayKey: string; model: string; langfuse: LangfuseKeys | null } | null;
};

type Settings = z.infer<typeof environmentSchema>;

function readStardust(settings: Settings): Config["stardust"] {
  const {
    AI_GATEWAY_API_KEY: gatewayKey,
    STARDUST_MODEL: model = DEFAULT_MODEL,
    LANGFUSE_PUBLIC_KEY: publicKey,
    LANGFUSE_SECRET_KEY: secretKey,
    LANGFUSE_BASE_URL: baseUrl,
  } = settings;
  if (!gatewayKey) return null;
  return {
    gatewayKey,
    model,
    langfuse: publicKey && secretKey ? { publicKey, secretKey, baseUrl } : null,
  };
}

export function readConfig(environment: Record<string, string | undefined>): Config {
  const isPreview = environment.VERCEL_ENV !== undefined && environment.VERCEL_ENV !== "production";
  if (isPreview) throw new Error("Previews never use the live settings");
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Missing or invalid settings: ${names}`);
  }
  const { data } = parsed;
  const address =
    data.APP_URL ??
    (data.VERCEL_PROJECT_PRODUCTION_URL && `https://${data.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (!address) throw new Error("Missing or invalid settings: APP_URL");
  return {
    databaseUrl: data.DATABASE_URL,
    secret: data.BETTER_AUTH_SECRET,
    google: { clientId: data.GOOGLE_CLIENT_ID, clientSecret: data.GOOGLE_CLIENT_SECRET },
    ownerEmail: data.OWNER_EMAIL,
    appUrl: new URL(address).origin,
    stardust: readStardust(data),
  };
}
