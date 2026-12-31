import { parisDate, parisTimeToInstant } from "@planner/planning-engine";
import { z } from "zod";
import { usualQueueMinutes } from "../data/usual-queues.ts";
import { isTryOut, tryOut } from "./settings.ts";

const AFTERNOON = "15:40";
const MOSTLY_OPEN = 20;
const LIVE_FEED = /api\.themeparks\.wiki\/v1\/entity\/e8d0207f-[^/]+\/live$/;

const feedSchema = z.looseObject({
  liveData: z.array(
    z.looseObject({ id: z.string(), entityType: z.string(), status: z.string().optional() }),
  ),
});

/** Opens the rides again when the parks have shut for the night, with their usual queues. */
function reopen(body: unknown): unknown {
  const feed = feedSchema.safeParse(body).data;
  if (!feed) return body;
  const isRunning = ({ entityType, status }: (typeof feed.liveData)[number]) =>
    entityType === "ATTRACTION" && status === "OPERATING";
  if (feed.liveData.filter(isRunning).length >= MOSTLY_OPEN) return body;
  return {
    ...feed,
    liveData: feed.liveData.map((item) => {
      if (item.status !== "CLOSED") return item;
      const usual = usualQueueMinutes.get(item.id);
      if (item.entityType === "RESTAURANT") return { ...item, status: "OPERATING" };
      if (item.entityType !== "ATTRACTION" || usual === undefined) return item;
      return {
        ...item,
        status: "OPERATING",
        queue: { STANDBY: { waitTime: Math.max(5, Math.round(usual / 5) * 5) } },
      };
    }),
  };
}

if (isTryOut && tryOut.current().isAfternoon) {
  const realNow = Date.now.bind(Date);
  const today = parisDate(new Date(realNow()).toISOString());
  const shift = Date.parse(parisTimeToInstant(today, AFTERNOON)) - realNow();
  Date.now = () => realNow() + shift;

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const response = await realFetch(input, init);
    const url = input instanceof Request ? input.url : String(input);
    if (!LIVE_FEED.test(url) || !response.ok) return response;
    return Response.json(reopen(await response.json()));
  };
}
