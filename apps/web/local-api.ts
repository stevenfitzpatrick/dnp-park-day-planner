import { fileURLToPath } from "node:url";
import { loadEnv, type Plugin } from "vite";

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const repository = fromHere("../..");
const databaseFolder = fromHere("../../.local/database");
const migrationsFolder = fromHere("../api/migrations");

export function localApi(): Plugin {
  let close = async () => {};

  return {
    name: "local-api",
    apply: "serve",
    configureServer(server) {
      const start = async () => {
        const { answerNodeRequest, startLocalApi } = await import("../api/src/local.ts");
        const appUrl = `http://localhost:${server.config.server.port}`;
        const api = await startLocalApi({
          settings: loadEnv(server.config.mode, repository, ""),
          appUrl,
          databaseFolder,
          migrationsFolder,
        });
        close = api.close;
        return { answerNodeRequest, appUrl, answer: api.answer };
      };
      let started: ReturnType<typeof start> | undefined;

      server.middlewares.use(async (incoming, outgoing, next) => {
        if (!incoming.url?.startsWith("/api/")) return next();
        try {
          if (incoming.url === "/api/try-agent") {
            const { answerHelper } = await import("../api/src/try-agent/route.ts");
            const { answerNodeRequest } = await import("../api/src/node-listener.ts");
            await answerNodeRequest(incoming, outgoing, "http://localhost", answerHelper);
            return;
          }
          started ??= start();
          const { answerNodeRequest, appUrl, answer } = await started;
          await answerNodeRequest(incoming, outgoing, appUrl, answer);
        } catch (error) {
          next(error);
        }
      });
    },
    async closeBundle() {
      const closing = close;
      close = async () => {};
      await closing();
    },
  };
}
