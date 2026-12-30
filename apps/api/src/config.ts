import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

const environmentSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  OWNER_EMAIL: emailSchema,
  APP_URL: z.url(),
});

export type Config = {
  databaseUrl: string;
  secret: string;
  google: { clientId: string; clientSecret: string };
  ownerEmail: string;
  appUrl: string;
};

export function readConfig(environment: Record<string, string | undefined>): Config {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Missing or invalid settings: ${names}`);
  }
  const { data } = parsed;
  return {
    databaseUrl: data.DATABASE_URL,
    secret: data.BETTER_AUTH_SECRET,
    google: { clientId: data.GOOGLE_CLIENT_ID, clientSecret: data.GOOGLE_CLIENT_SECRET },
    ownerEmail: data.OWNER_EMAIL,
    appUrl: new URL(data.APP_URL).origin,
  };
}
