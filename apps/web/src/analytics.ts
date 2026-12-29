import { inject } from "@vercel/analytics";

export function countVisits(deployment: unknown) {
  if (deployment === "production") inject({ mode: "production" });
}
