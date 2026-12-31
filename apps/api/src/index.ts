import { createApp } from "./app.ts";
import { type Config, readConfig } from "./config.ts";
import { connect } from "./db/database.ts";

type Handler = (request: Request) => Response | Promise<Response>;

export const notReady: Handler = () =>
  Response.json(
    { error: "not-ready" },
    { status: 503, headers: { "cache-control": "no-store", "retry-after": "3600" } },
  );

export function readConfigOrExplain(
  environment: Record<string, string | undefined>,
): Config | null {
  try {
    return readConfig(environment);
  } catch (error) {
    console.error("Sign-in is off.", error instanceof Error ? error.message : "Unknown reason");
    return null;
  }
}

export function serve(environment: Record<string, string | undefined>): Handler {
  const config = readConfigOrExplain(environment);
  return config ? createApp(connect(config.databaseUrl), config).fetch : notReady;
}
