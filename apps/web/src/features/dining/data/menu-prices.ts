import { menuFor } from "./menus/index.ts";

export const adultPriceOf = ({ id, name }: { id: string; name: string }) =>
  menuFor(id, name)?.cost?.adult.from ?? null;
