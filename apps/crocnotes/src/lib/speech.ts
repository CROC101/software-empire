/** Turning speech into note text with the recogniser built into the browser. */
import { MAX_TEXT } from "./doc";

export type Heard = { text: string; confidence: number };

type Result = ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean };
export type Recogniser = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/** Not in TypeScript's DOM types, and Chrome and Safari still use the prefixed name. */
export function recogniser(): Recogniser | undefined {
  const scope = window as unknown as Record<string, (new () => Recogniser) | undefined>;
  const Made = scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
  return Made && new Made();
}

/** Below this the browser is unsure; 0 means it did not say. */
const UNSURE = 0.75;

/** Adds what was heard to the note; unsure phrases are highlighted so they can be checked. */
export function addHeard(text: string, heard: readonly Heard[]): string {
  const said = heard
    .map(({ text: phrase, confidence }) => {
      const clean = phrase.replaceAll("=", "").trim();
      return clean && confidence > 0 && confidence < UNSURE ? `==${clean}==` : clean;
    })
    .filter(Boolean)
    .join(" ");
  if (!said) return text;
  return `${text}${text && !/\s$/.test(text) ? " " : ""}${said}`.slice(0, MAX_TEXT);
}
