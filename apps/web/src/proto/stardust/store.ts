import { useSyncExternalStore } from "react";

export type Card = {
  kind: "ride" | "meal";
  placeId: string;
  name: string;
  inMinutes: number;
  facts: string;
};
export type Added = {
  entryId: string;
  at: string | null;
  undoStart: (() => void) | null | undefined;
};
export type Choice = { label: string; key: Key };
export type Message = {
  id: number;
  from: "you" | "stardust";
  text: string;
  state: "thinking" | "streaming" | "done" | "stopped" | "failed";
  key?: Key;
  steps?: string[] | undefined;
  choices?: Choice[] | undefined;
  card?: Card | undefined;
  added?: Added | undefined;
};
export type Key = "next" | "eat" | "eat-quick" | "eat-sit" | "rain" | "other";

type Reply = { text: string; steps: string[]; choices?: Choice[]; card?: Card };

const replies: Record<Key, Reply> = {
  next: {
    steps: ["Read your day", "Checked sample queues", "Compared walks"],
    text: "Peter Pan’s Flight is your best bet. It’s a short walk, the queue is about 25 minutes, and you would still be out well before your next booking.",
    card: {
      kind: "ride",
      placeId: "7c5b2c2d-1082-4e5c-b155-dc492db16e6e",
      name: "Peter Pan's Flight",
      inMinutes: 10,
      facts: "4 min walk · 25 min queue · indoors",
    },
  },
  eat: {
    steps: ["Read your day"],
    text: "Happy to. What sort of lunch do you have in mind?",
    choices: [
      { label: "Something quick", key: "eat-quick" },
      { label: "A proper sit down", key: "eat-sit" },
    ],
  },
  "eat-quick": {
    steps: ["Found food nearby", "Checked opening times"],
    text: "Toad Hall Restaurant is close and serves at a counter, so you can be eating in a few minutes. It fits before your afternoon without rushing anyone.",
    card: {
      kind: "meal",
      placeId: "d0f981f2-9813-45a4-a623-a34380247b62",
      name: "Toad Hall Restaurant",
      inMinutes: 20,
      facts: "6 min walk · counter service",
    },
  },
  "eat-sit": {
    steps: ["Found table service", "Checked opening times"],
    text: "For a sit down, I would head to Agrabah Café. Allow about an hour. I can add the time to your day, but I can’t book a table for you.",
    card: {
      kind: "meal",
      placeId: "sample-agrabah",
      name: "Agrabah Café Restaurant",
      inMinutes: 45,
      facts: "9 min walk · buffet · no booking made",
    },
  },
  rain: {
    steps: ["Read your day", "Looked at sample weather"],
    text: "Go under cover. Pirates of the Caribbean is indoors for both the queue and the ride, and it takes long enough for a shower to pass.",
    card: {
      kind: "ride",
      placeId: "0d822af0-bf02-47a7-bc29-672d2fa4f7ab",
      name: "Pirates of the Caribbean",
      inMinutes: 15,
      facts: "7 min walk · 20 min queue · indoors",
    },
  },
  other: {
    steps: ["Read your day"],
    text: "This is a sample, so I only know a few answers. Try asking what to do next, where to eat, or what to do if it rains.",
  },
};

export const starters: { label: string; key: Key }[] = [
  { label: "What should we do next?", key: "next" },
  { label: "Where shall we eat?", key: "eat" },
  { label: "What if it rains?", key: "rain" },
];

const keyFor = (text: string): Key => {
  if (/next|ride|now/i.test(text)) return "next";
  if (/quick/i.test(text)) return "eat-quick";
  if (/eat|lunch|food|dinner/i.test(text)) return "eat";
  if (/rain|wet|indoor/i.test(text)) return "rain";
  return "other";
};

type State = { open: boolean; messages: Message[]; offline: boolean };

let state: State = { open: false, messages: [], offline: !navigator.onLine };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let lastId = 0;
const WORDS_PER_SECOND = 18;

export function set(change: Partial<State>) {
  state = { ...state, ...change };
  for (const listener of listeners) listener();
}

export const useProto = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );

export const patch = (id: number, change: Partial<Message>) =>
  set({ messages: state.messages.map((m) => (m.id === id ? { ...m, ...change } : m)) });

export const isBusy = (messages: Message[]) => {
  const last = messages.at(-1);
  return last?.state === "thinking" || last?.state === "streaming";
};

function answer(id: number, key: Key) {
  const reply = replies[key];
  if (state.offline) {
    patch(id, { state: "failed" });
    return;
  }
  patch(id, {
    state: "thinking",
    key,
    text: "",
    steps: reply.steps,
    choices: undefined,
    card: undefined,
  });
  const words = reply.text.split(" ");
  let count = 0;
  const next = () => {
    if (state.offline) return patch(id, { state: "failed" });
    count += 1;
    const done = count >= words.length;
    patch(id, {
      state: done ? "done" : "streaming",
      text: words.slice(0, count).join(" "),
      ...(done && { choices: reply.choices, card: reply.card }),
    });
    if (!done) timer = setTimeout(next, 1000 / WORDS_PER_SECOND);
  };
  timer = setTimeout(next, 1100);
}

export function ask(text: string, key: Key = keyFor(text)) {
  if (isBusy(state.messages) || !text.trim() || state.offline) return;
  const you: Message = { id: ++lastId, from: "you", text: text.trim(), state: "done" };
  const star: Message = { id: ++lastId, from: "stardust", text: "", state: "thinking" };
  set({ messages: [...state.messages.map((m) => ({ ...m, choices: undefined })), you, star] });
  answer(star.id, key);
}

export function retry(id: number, key: Key) {
  clearTimeout(timer);
  answer(id, key);
}

export function stop() {
  clearTimeout(timer);
  const last = state.messages.at(-1);
  if (last) patch(last.id, { state: "stopped" });
}

export function newChat() {
  clearTimeout(timer);
  set({ messages: [] });
}

export const openStardust = () => set({ open: true });

window.addEventListener("online", () => set({ offline: false }));
window.addEventListener("offline", () => set({ offline: true }));
