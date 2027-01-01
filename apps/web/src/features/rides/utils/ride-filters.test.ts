import { describe, expect, it } from "vitest";
import { rideFacts } from "@/services/themeparks/catalog/ride-facts.ts";
import type { Queue } from "@/services/themeparks/queues.ts";
import { passesFilters, type RideFilterId } from "./ride-filters.ts";

const RC_RACER = "15bad9c3-8378-4ac5-ab90-2f8d0ee09d26";
const RATATOUILLE = "73e1c590-ef8f-496c-bf6c-d7e7fde0c7df";
const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
const DUMBO = "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9";
const PHILHARMAGIC = "a970c245-4924-48bd-bced-efc14850b116";

const ride = (id: string, changes: Partial<Queue> = {}): Queue => ({
  id,
  name: id,
  parkId: null,
  status: "open",
  waitMinutes: 10,
  premierAccess: null,
  singleRider: null,
  statusSince: null,
  ...changes,
});
const passing = (...chosen: RideFilterId[]) =>
  [RC_RACER, RATATOUILLE, BIG_THUNDER, DUMBO].filter((id) => passesFilters(ride(id), chosen));

describe("filtering the rides", () => {
  it("keeps every ride until a filter is chosen", () => {
    expect(passing()).toHaveLength(4);
  });

  it("keeps the rides that match", () => {
    expect(passing("single-rider")).toEqual([RC_RACER, RATATOUILLE]);
    expect(passing("premier-access")).toEqual([RATATOUILLE, BIG_THUNDER]);
    expect(passing("no-height-limit")).toEqual([RATATOUILLE, DUMBO]);
    expect(passing("thrill")).toEqual([RC_RACER, BIG_THUNDER]);
    expect(passing("parent-swap")).toEqual([RC_RACER, BIG_THUNDER]);
  });

  it("keeps only rides that match every chosen filter", () => {
    expect(passing("single-rider", "premier-access")).toEqual([RATATOUILLE]);
    expect(passing("no-height-limit", "thrill")).toEqual([]);
  });

  it("never treats an unknown height as no limit", () => {
    expect(passesFilters(ride(PHILHARMAGIC), ["no-height-limit"])).toBe(false);
    expect(passesFilters(ride("a new ride"), ["no-height-limit"])).toBe(false);
  });

  it("believes the live feed about a ride we haven't checked", () => {
    const reported = ride("a new ride", {
      singleRider: { waitMinutes: null },
      premierAccess: { sale: "finished", priceEuros: null, nextSlot: null },
    });
    expect(passesFilters(reported, ["single-rider", "premier-access"])).toBe(true);
  });

  it("knows nine rides with a single rider queue", () => {
    expect([...rideFacts.values()].filter(({ hasSingleRider }) => hasSingleRider)).toHaveLength(9);
  });
});
