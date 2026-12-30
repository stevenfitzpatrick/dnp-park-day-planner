import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

const environmentSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  OWNER_EMAIL: emailSchema,
  APP_URL: z.url().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().min(1).optional(),
});

export type Config = {
  databaseUrl: string;
  secret: string;
  google: { clientId: string; clientSecret: string };
  ownerEmail: string;
  appUrl: string;
};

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
  };
}
