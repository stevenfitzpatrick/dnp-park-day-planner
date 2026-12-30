export type {};

declare const self: ServiceWorkerGlobalScope;
declare const APP_FILES: string[];
declare const APP_VERSION: string;

const APP_PAGE = "/";
const WEAK_SIGNAL_AFTER = 3_000;
const CACHE_PREFIX = "park-day-planner:app:";
const CACHE_NAME = CACHE_PREFIX + APP_VERSION;

async function saveApp() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_FILES.map((file) => new Request(file, { cache: "no-cache" })));
  await self.skipWaiting();
}

async function dropOldVersions() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)),
  );
}

const saved = async (file: string) => (await caches.open(CACHE_NAME)).match(file);

async function openPage(request: Request): Promise<Response> {
  const latest = fetch(request);
  const giveUp = new Promise<undefined>((resolve) => {
    setTimeout(resolve, WEAK_SIGNAL_AFTER);
  });
  const answer = await Promise.race([latest, giveUp]).catch(() => undefined);
  return answer ?? (await saved(APP_PAGE)) ?? latest;
}

const openFile = async (request: Request, file: string) => (await saved(file)) ?? fetch(request);

self.addEventListener("install", (event) => event.waitUntil(saveApp()));
self.addEventListener("activate", (event) => event.waitUntil(dropOldVersions()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin) return;
  if (pathname.startsWith("/api/")) return;
  if (request.mode === "navigate" && !pathname.includes(".")) event.respondWith(openPage(request));
  else if (APP_FILES.includes(pathname)) event.respondWith(openFile(request, pathname));
});
