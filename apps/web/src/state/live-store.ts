export type Unknown = { status: "unknown" };
export type Live<Known> = { status: "checking" } | Unknown | Known;
export type RefreshOutcome = "updated" | "already-recent" | "failed";
type Reading = { status: "known"; measuredAt: number };

const MINUTE = 60_000;
const RETRY_AFTER = 5 * MINUTE;
const RECENT_FOR = MINUTE;
const KEEP_FOR_MINUTES = 60;
const GIVE_UP_AFTER = 10_000;

export const UNKNOWN: Unknown = { status: "unknown" };
export const askNothing = () => () => {};

export function withoutOldNews<Known extends Reading>(
  reading: Known,
  now: number,
  keepForMinutes = KEEP_FOR_MINUTES,
): Known | Unknown {
  return now - reading.measuredAt > keepForMinutes * MINUTE ? UNKNOWN : reading;
}

export function createLiveStore<Known extends Reading>({
  url,
  refreshEveryMinutes,
  keepForMinutes,
  parse,
  pause,
}: {
  url: string | ((ask: (url: string) => Promise<unknown>) => Promise<unknown>);
  refreshEveryMinutes: number;
  keepForMinutes?: number;
  parse: (body: unknown, now: number) => Known | Unknown;
  pause?: {
    canWait: (reading: Known, now: number) => boolean;
    watch: (listener: () => void) => () => void;
  };
}) {
  const listeners = new Set<() => void>();
  let latest: Live<Known> = { status: "checking" };
  let refreshDueAt = 0;
  let answeredAt = Number.NEGATIVE_INFINITY;
  let inFlight: Promise<RefreshOutcome> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let session: AbortController | undefined;
  let stopWatching: (() => void) | undefined;

  const show = (next: Live<Known>) => {
    if (next === latest) return;
    latest = next;
    for (const listener of listeners) listener();
  };

  const isPaused = () =>
    latest.status === "known" && pause !== undefined && pause.canWait(latest, Date.now());

  const dropOldNews = () => {
    if (latest.status === "known" && !isPaused())
      show(withoutOldNews(latest, Date.now(), keepForMinutes));
  };

  const load = async (signal: AbortSignal): Promise<Known | Unknown> => {
    const read = async (address: string): Promise<unknown> => {
      const response = await fetch(address, {
        credentials: "omit",
        signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_AFTER)]),
      });
      if (!response.ok) throw new Error(`Answered ${response.status}`);
      return response.json();
    };
    try {
      return parse(await (typeof url === "string" ? read(url) : url(read)), Date.now());
    } catch {
      return UNKNOWN;
    }
  };

  const ask = async ({ signal }: AbortController): Promise<RefreshOutcome> => {
    clearTimeout(timer);
    refreshDueAt = Number.POSITIVE_INFINITY;
    const answer = await load(signal);
    if (signal.aborted) return "failed";
    const arrived = answer.status === "known";
    if (arrived) answeredAt = Date.now();
    if (arrived || latest.status !== "known") show(answer);
    else dropOldNews();
    const wait = arrived ? refreshEveryMinutes * MINUTE : RETRY_AFTER;
    refreshDueAt = Date.now() + wait;
    timer = setTimeout(refreshIfDue, wait);
    return arrived ? "updated" : "failed";
  };

  const refresh = (current: AbortController) => {
    const asking = ask(current).finally(() => {
      if (inFlight === asking) inFlight = undefined;
    });
    inFlight = asking;
    return asking;
  };

  const refreshNow = async (): Promise<RefreshOutcome> => {
    if (!session) return "failed";
    if (inFlight) return inFlight;
    if (latest.status === "known" && Date.now() - answeredAt < RECENT_FOR) return "already-recent";
    return refresh(session);
  };

  const refreshIfDue = () => {
    if (!session || document.visibilityState === "hidden") return;
    dropOldNews();
    if (Date.now() < refreshDueAt) return;
    if (isPaused()) {
      clearTimeout(timer);
      timer = setTimeout(refreshIfDue, RETRY_AFTER);
    } else void refresh(session);
  };

  const start = () => {
    session = new AbortController();
    document.addEventListener("visibilitychange", refreshIfDue, { signal: session.signal });
    dropOldNews();
    const wait = refreshDueAt - Date.now();
    if (wait <= 0 && !isPaused()) void refresh(session);
    else timer = setTimeout(refreshIfDue, wait);
    stopWatching = pause?.watch(refreshIfDue);
  };

  const stop = () => {
    session?.abort();
    session = undefined;
    inFlight = undefined;
    stopWatching?.();
    stopWatching = undefined;
    clearTimeout(timer);
    if (refreshDueAt === Number.POSITIVE_INFINITY) refreshDueAt = 0;
  };

  const forget = () => {
    latest = { status: "checking" };
    refreshDueAt = 0;
    answeredAt = Number.NEGATIVE_INFINITY;
  };

  return {
    current: () => latest,
    forget,
    refreshNow,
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
