/** Every document kept in this browser, and which one is open. */
import { newDoc, toDoc, type Doc } from "./doc";
import { kept, mark } from "./trash";

export type Shelf = { active: string; docs: Doc[] };

export const SHELF_KEY = "crocnotes-docs";
/** The single note kept before documents. It is read once and left where it is. */
const OLD_KEY = "goodnotes";
// shortcut: all documents share localStorage (about 5 MB); move to IndexedDB with sync in round 3
export const MAX_DOCS = 50;

export const MAX_FOLDERS = 20;

export const liveDocs = ({ docs }: Shelf) => docs.filter((doc) => doc.deletedAt === null);

export const openDoc = (shelf: Shelf): Doc =>
  liveDocs(shelf).find((doc) => doc.id === shelf.active) ?? (liveDocs(shelf)[0] as Doc);

function oldNote(): unknown {
  try {
    return JSON.parse(localStorage.getItem(OLD_KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Always gives at least one document that is not in the trash. */
export function toShelf(value: unknown): Shelf {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Shelf>;
  const docs = Array.isArray(raw.docs) ? kept(raw.docs.map(toDoc)) : [toDoc(oldNote())];
  const shelf = { active: typeof raw.active === "string" ? raw.active : "", docs };
  if (!liveDocs(shelf).length) shelf.docs.push(newDoc());
  return { ...shelf, active: openDoc(shelf).id };
}

/** Puts a changed document in its place. */
export const putDoc = (shelf: Shelf, next: Doc): Shelf => ({
  ...shelf,
  docs: shelf.docs.map((doc) => (doc.id === next.id ? { ...next, updatedAt: Date.now() } : doc)),
});

export const addDoc = (shelf: Shelf, doc: Doc): Shelf => ({
  active: doc.id,
  docs: [...shelf.docs, doc],
});

/** To the trash, never gone: there is always one document left to write in. */
export function trashDoc(shelf: Shelf, id: string): Shelf {
  const next = { ...shelf, docs: mark(shelf.docs, id, Date.now()) };
  if (!liveDocs(next).length) return addDoc(next, newDoc());
  return { ...next, active: openDoc(next).id };
}

/** Folders made here plus the ones documents arrived with. */
export const foldersOf = (shelf: Shelf, made: string[]) =>
  [...new Set([...made, ...liveDocs(shelf).map((doc) => doc.folder)])].filter(Boolean).sort();

export const moveDocs = (shelf: Shelf, which: (doc: Doc) => boolean, folder: string): Shelf =>
  shelf.docs.filter(which).reduce((next, doc) => putDoc(next, { ...doc, folder }), shelf);

/** True once something was written here: a returning visitor gets the app's own home page. */
export const hasWork = () => [SHELF_KEY, OLD_KEY].some((key) => localStorage.getItem(key) !== null);
