import { useSyncExternalStore } from "react";

type Heard = { isFinal: boolean; 0: { transcript: string } };
type Recogniser = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<Heard> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

declare global {
  var webkitSpeechRecognition: (new () => Recogniser) | undefined;
}

type Voice = {
  phase: "quiet" | "listening" | "speaking";
  words: string;
  problem: string | null;
};

const quiet: Voice = { phase: "quiet", words: "", problem: null };
const problems: Record<string, string> = {
  "not-allowed": "Chrome isn't allowed to use the microphone here. Tap a question instead.",
  "no-speech": "I didn't hear anything.",
  network: "Chrome couldn't reach its speech service. Tap a question instead.",
};

let state = quiet;
let recogniser: Recogniser | null = null;
const listeners = new Set<() => void>();

function show(next: Voice) {
  state = next;
  for (const listener of listeners) listener();
}

function stop() {
  const current = recogniser;
  recogniser = null;
  current?.abort();
  window.speechSynthesis?.cancel();
  if (state !== quiet) show(quiet);
}

export const voice = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  current: () => state,
  stop,
  listen: (onHeard: (words: string) => void) => {
    stop();
    const Recognition = globalThis.webkitSpeechRecognition;
    if (!Recognition) {
      show({ ...quiet, problem: "This browser can't listen. Tap a question instead." });
      return;
    }
    const current = new Recognition();
    recogniser = current;
    current.lang = "en-GB";
    current.interimResults = true;
    current.onresult = ({ results }) => {
      const heard = Array.from(results);
      const words = heard.map((part) => part[0].transcript).join("");
      show({ phase: "listening", words, problem: null });
      if (!heard.every(({ isFinal }) => isFinal)) return;
      stop();
      onHeard(words);
    };
    current.onerror = ({ error }) => {
      if (recogniser !== current) return;
      recogniser = null;
      show({ ...quiet, problem: problems[error] ?? "I couldn't listen just then." });
    };
    current.onend = () => {
      if (recogniser !== current) return;
      recogniser = null;
      show(quiet);
    };
    show({ phase: "listening", words: "", problem: null });
    current.start();
  },
  say: (words: string) => {
    if (!window.speechSynthesis) return;
    const speech = new SpeechSynthesisUtterance(words);
    speech.lang = "en-GB";
    speech.onend = () => {
      if (state.phase === "speaking") show(quiet);
    };
    show({ phase: "speaking", words: "", problem: null });
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  },
};

export const useVoice = () => useSyncExternalStore(voice.subscribe, voice.current);
