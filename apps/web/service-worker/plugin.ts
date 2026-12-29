import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const WORKER_FILE = "service-worker.js";

export function savedApp(): Plugin {
  let folder = "";
  return {
    name: "saved-app",
    apply: "build",
    config: () => ({
      build: {
        rolldownOptions: {
          input: {
            index: join(import.meta.dirname, "../index.html"),
            "service-worker": join(import.meta.dirname, "service-worker.ts"),
          },
          output: {
            entryFileNames: ({ name }) =>
              name === "service-worker" ? WORKER_FILE : "assets/[name]-[hash].js",
          },
        },
      },
    }),
    configResolved: ({ root, build }) => {
      folder = join(root, build.outDir);
    },
    closeBundle: () => {
      const files = readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== WORKER_FILE)
        .map((entry) => join(entry.parentPath, entry.name))
        .sort();
      const version = createHash("sha256");
      for (const file of files)
        version.update(file.slice(folder.length)).update(readFileSync(file));
      const addresses = files.map((file) =>
        file.slice(folder.length).replaceAll("\\", "/").replace("/index.html", "/"),
      );
      const worker = join(folder, WORKER_FILE);
      writeFileSync(
        worker,
        `const APP_FILES=${JSON.stringify(addresses)},APP_VERSION="${version.digest("hex").slice(0, 16)}";${readFileSync(worker, "utf8")}`,
      );
    },
  };
}
