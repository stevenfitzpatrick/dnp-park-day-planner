import { z } from "zod";
import { readStored } from "@/services/storage.ts";
import { tripSchema } from "../utils/trip.ts";

export const DEVICE_TRIPS_KEY = "park-day-planner:device-trips";

const deviceTripsSchema = z.object({
  /** The id of the trip `loadTrip` returns. */
  localId: z.uuid(),
  others: z.array(z.object({ id: z.uuid(), trip: tripSchema })),
});
export type DeviceTrips = z.infer<typeof deviceTripsSchema>;
export type DeviceTrip = DeviceTrips["others"][number];

/** Links hold these ids, so a new one is saved at once. */
export function loadDeviceTrips(): DeviceTrips {
  const saved = readStored(DEVICE_TRIPS_KEY, deviceTripsSchema);
  if (saved) return saved;
  const none = { localId: crypto.randomUUID(), others: [] };
  saveDeviceTrips(none);
  return none;
}

export function saveDeviceTrips(trips: DeviceTrips): void {
  try {
    localStorage.setItem(DEVICE_TRIPS_KEY, JSON.stringify(trips));
  } catch {
    return;
  }
}
