import { and, eq, exists, or, type SQL } from "drizzle-orm";
import type { Database } from "./db/database.ts";
import { appInvite, trip, tripShare } from "./db/schema.ts";

export type Person = { userId: string; email: string; name: string };

export type Access = Person & {
  isAppOwner: boolean;
  canCreateTrips: boolean;
};

type Invitation = Pick<Access, "isAppOwner" | "canCreateTrips">;

export async function findInvitation(
  db: Database,
  ownerEmail: string,
  email: string,
): Promise<Invitation | null> {
  if (email === ownerEmail) return { isAppOwner: true, canCreateTrips: true };
  const [invited] = await db
    .select({ removedAt: appInvite.removedAt })
    .from(appInvite)
    .where(eq(appInvite.email, email));
  if (invited?.removedAt) return null;
  if (invited) return { isAppOwner: false, canCreateTrips: true };
  const [shared] = await db
    .select({ id: tripShare.id })
    .from(tripShare)
    .where(eq(tripShare.email, email))
    .limit(1);
  return shared ? { isAppOwner: false, canCreateTrips: false } : null;
}

const ownedBy = (access: Access): SQL | undefined =>
  access.canCreateTrips ? eq(trip.ownerId, access.userId) : undefined;

export const canOpen = (db: Database, access: Access): SQL | undefined =>
  or(
    ownedBy(access),
    exists(
      db
        .select({ id: tripShare.id })
        .from(tripShare)
        .where(and(eq(tripShare.tripId, trip.id), eq(tripShare.email, access.email))),
    ),
  );

export const isOwner = (access: Access, ownerId: string): boolean =>
  access.canCreateTrips && ownerId === access.userId;
