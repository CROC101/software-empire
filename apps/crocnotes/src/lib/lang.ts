// The interface language. Read once: switching reloads the page, so module-level labels follow.
export type Lang = "th" | "en";

const KEY = "crocnotes.lang";

function saved(): Lang {
  try {
    // no choice made here yet: follow em-lang from another crocwork app (inline: vite.config loads this file)
    const shared = /(?:^|;\s*)em-lang=en(?:;|$)/u.test(document.cookie) ? "en" : "th";
    return (localStorage.getItem(KEY) ?? shared) === "en" ? "en" : "th";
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
