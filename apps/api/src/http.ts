import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import type { Access, Person } from "./access.ts";

export type AppEnv = { Variables: { person: Person; access: Access } };

export const refuse = (status: 400 | 401 | 403 | 404 | 409 | 429 | 503, error: string) =>
  new HTTPException(status, { res: Response.json({ error }, { status }) });

export async function readBody<Schema extends z.ZodType>(
  c: Context,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw refuse(400, "invalid-request");
  return parsed.data;
}

export function readId(value: string | undefined): string {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) throw refuse(404, "not-found");
  return parsed.data;
}
