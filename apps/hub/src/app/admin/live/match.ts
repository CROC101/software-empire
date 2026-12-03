/** The bit of a DOM element the matcher reads, so it runs (and is tested) without a browser. */
export type Box = { textContent: string | null; children: ArrayLike<Box> };

/** Words as a reader sees them: runs of spaces and line breaks are one space. */
export const words = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Where each text sits on the page: the one element that holds exactly those words and nothing
 * but text (no child elements, so typing over it cannot wipe markup). A text that shows up in two
 * places is left out, since we could not tell which one the field drives. Elements `seen` turns
 * down (hidden menus, screen-reader copies) do not count at all.
 */
export function findTexts<E extends Box>(
  root: E,
  texts: readonly string[],
  seen: (el: E) => boolean = () => true,
): Map<string, E> {
  const wanted = new Set(texts.map(words).filter(Boolean));
  const hits = new Map<string, E[]>();
  const walk = (el: E) => {
    const kids = Array.from(el.children) as E[];
    if (kids.length === 0) {
      const t = words(el.textContent ?? "");
      if (wanted.has(t) && seen(el)) hits.set(t, [...(hits.get(t) ?? []), el]);
    }
    kids.forEach(walk);
  };
  walk(root);
  const found = new Map<string, E>();
  for (const [t, els] of hits) if (els.length === 1 && els[0]) found.set(t, els[0]);
  return found;
}
