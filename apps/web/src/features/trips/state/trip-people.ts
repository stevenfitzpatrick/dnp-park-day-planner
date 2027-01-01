import { z } from "zod";
import { call, send } from "@/features/auth/state/account.ts";

const personSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string().nullable(),
  joined: z.boolean(),
  inviteEndsAt: z.iso.datetime().nullable(),
  inviteEnded: z.boolean(),
});
export type TripPerson = z.infer<typeof personSchema>;

const peopleSchema = z.object({
  owner: z.object({ name: z.string(), email: z.string() }).nullable(),
  people: z.array(personSchema),
});
export type TripPeople = z.infer<typeof peopleSchema>;

const refusalSchema = z.object({ error: z.string() });
export type Refusal = "already-yours" | "too-many-people" | "not-saved-yet" | "unreachable";

const refusals = new Map<string, Refusal>([
  ["already-yours", "already-yours"],
  ["too-many-people", "too-many-people"],
  ["not-found", "not-saved-yet"],
]);

const cleanEmail = z.email();
export function readEmail(typed: string): string | null {
  const parsed = cleanEmail.safeParse(typed.trim().toLowerCase());
  return parsed.success ? parsed.data : null;
}

async function readPeople(request: Promise<Response>): Promise<TripPeople | Refusal> {
  try {
    const response = await request;
    const answer: unknown = await response.json();
    if (response.ok) return peopleSchema.parse(answer);
    const refusal = refusalSchema.safeParse(answer);
    return (refusal.success && refusals.get(refusal.data.error)) || "unreachable";
  } catch {
    return "unreachable";
  }
}

export const loadPeople = (tripId: string) => readPeople(call(`/trips/${tripId}/people`));

export const addPerson = (tripId: string, email: string) =>
  readPeople(send(`/trips/${tripId}/people`, { email }));

export async function removePerson(tripId: string, shareId: string): Promise<boolean> {
  try {
    return (await send(`/trips/${tripId}/people/${shareId}`, {}, "DELETE")).ok;
  } catch {
    return false;
  }
}
