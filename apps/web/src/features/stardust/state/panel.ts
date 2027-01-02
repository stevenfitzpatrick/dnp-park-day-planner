import { createStore } from "@/shared/utils/store.ts";

const open = createStore(false);

/** Kept outside the page, so the chat stays open from one page to the next. */
export const stardustPanel = { show: open.set };

export const useStardustOpen = open.useValue;
