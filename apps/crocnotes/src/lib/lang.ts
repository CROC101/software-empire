// The interface language. Read once: switching reloads the page, so module-level labels follow.
export type Lang = "th" | "en";

const KEY = "crocnotes.lang";

function saved(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "th";
  } catch {
    return "th"; // no storage (private mode, or the worker)
  }
}

export const lang = saved();
if (typeof document !== "undefined") document.documentElement.lang = lang;

export const tr = (th: string, en: string): string => (lang === "en" ? en : th);

export function setLang(next: Lang) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    return;
  }
  location.reload();
}
