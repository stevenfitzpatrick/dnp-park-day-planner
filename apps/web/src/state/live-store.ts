export type Unknown = { status: "unknown" };
export type Live<Known> = { status: "checking" } | Unknown | Known;
type Reading = { status: "known"; measuredAt: number };

const MINUTE = 60_000;
const RETRY_AFTER = 5 * MINUTE;
const TOO_OLD = 60 * MINUTE;
const GIVE_UP_AFTER = 10_000;

export const UNKNOWN: Unknown = { status: "unknown" };

export function withoutOldNews<Known extends Reading>(
  reading: Known,
  now: number,
): Known | Unknown {
  return now - reading.measuredAt > TOO_OLD ? UNKNOWN : reading;
}

export function createLiveStore<Known extends Reading>({
  url,
  refreshEveryMinutes,
  parse,
}: {
  url: string;
  refreshEveryMinutes: number;
  parse: (body: unknown, now: number) => Known | Unknown;
}) {
  const listeners = new Set<() => void>();
  let latest: Live<Known> = { status: "checking" };
  let refreshDueAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let session: AbortController | undefined;

  const show = (next: Live<Known>) => {
    if (next === latest) return;
    latest = next;
    for (const listener of listeners) listener();
  };

  const dropOldNews = () => {
    if (latest.status === "known") show(withoutOldNews(latest, Date.now()));
  };

  const load = async (signal: AbortSignal): Promise<Known | Unknown> => {
    try {
      const response = await fetch(url, {
        credentials: "omit",
        signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_AFTER)]),
      });
      return response.ok ? parse(await response.json(), Date.now()) : UNKNOWN;
    } catch {
      return UNKNOWN;
    }
  };

  const refresh = async ({ signal }: AbortController) => {
    clearTimeout(timer);
    refreshDueAt = Number.POSITIVE_INFINITY;
    const answer = await load(signal);
    if (signal.aborted) return;
    const arrived = answer.status === "known";
    if (arrived || latest.status !== "known") show(answer);
    else dropOldNews();
    const wait = arrived ? refreshEveryMinutes * MINUTE : RETRY_AFTER;
    refreshDueAt = Date.now() + wait;
    timer = setTimeout(refreshIfDue, wait);
  };

  const refreshIfDue = () => {
    if (!session || document.visibilityState === "hidden") return;
    dropOldNews();
    if (Date.now() >= refreshDueAt) void refresh(session);
  };

  const start = () => {
    session = new AbortController();
    document.addEventListener("visibilitychange", refreshIfDue, { signal: session.signal });
    dropOldNews();
    const wait = refreshDueAt - Date.now();
    if (wait <= 0) void refresh(session);
    else timer = setTimeout(refreshIfDue, wait);
  };

  const stop = () => {
    session?.abort();
    session = undefined;
    clearTimeout(timer);
    if (refreshDueAt === Number.POSITIVE_INFINITY) refreshDueAt = 0;
  };

  const forget = () => {
    latest = { status: "checking" };
    refreshDueAt = 0;
  };

  return {
    current: () => latest,
    forget,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) start();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
  };
}
