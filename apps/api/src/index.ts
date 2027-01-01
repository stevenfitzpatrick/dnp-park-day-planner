import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { connect } from "./db/database.ts";
import { createStardust } from "./stardust/stardust.ts";

type Handler = (request: Request) => Response | Promise<Response>;

const notReady: Handler = () =>
  Response.json(
    { error: "not-ready" },
    { status: 503, headers: { "cache-control": "no-store", "retry-after": "3600" } },
  );

export function serve(
  environment: Record<string, string | undefined>,
  openDatabase = connect,
): Handler {
  try {
    const config = readConfig(environment);
    return createApp(openDatabase(config.databaseUrl), config, createStardust(config)).fetch;
  } catch (error) {
    console.error("Sign-in is off.", error instanceof Error ? error.message : "Unknown reason");
    return notReady;
  }
}
