import { tr } from "./lang";
/** The open work: the note, plus the pen lines that stay in this browser. */
import { LOOK } from "./ink";
import { toItems, type Item } from "./items";
import { toLook, type Note } from "./link";
import { toStrokes, type Stroke } from "./pen";

/** Words placed by hand on one page, at CSS px from its top left corner. */
export const MAX_PAGES = 20;
/** w is set when a typed line was lifted out, so that it keeps wrapping as it did */
export type Box = { id: string; page: number; x: number; y: number; text: string; w?: number };

/** A note to yourself pinned on a page: shown on screen only, never exported or printed. */
export type Comment = { id: string; page: number; x: number; y: number; text: string };
export const MAX_COMMENTS = 50;
export const MAX_COMMENT = 500;

/** What the presenter wants to remember about one page. */
export type PageNote = { id: string; page: number; text: string };
export const MAX_PAGE_NOTE = 2000;

export type Doc = Note & {
  notes: PageNote[];
  comments: Comment[];
  strokes: Stroke[];
  boxes: Box[];
  items: Item[];
  /** blank pages added by hand are kept up to this number */
  pages: number;
  /** the folder it is filed in, empty: none */
  folder: string;
  /** ids of the handwriting sets to write with, empty: all of them */
  sets: string[];
  id: string;
  /** empty: the first line of the text names the document */
  title: string;
  updatedAt: number;
  /** when it went to the trash */
  deletedAt: number | null;
};

export const MAX_BOXES = 40;
export const MAX_BOX_TEXT = 500;
export const BOX_WIDTH = 300;

/** About 20 pages: more would make every key press wait. */
export const MAX_TEXT = 20_000;

const SAMPLE = tr(
  "# จดก่อนสอบพรุ่งนี้\nพิมพ์ทางซ้าย ลายมือขึ้นบนกระดาษทันที ตัวอักษรเดียวกันที่อยู่ใกล้กันจะไม่เหมือนกันเป๊ะ เหมือนเราเขียนเอง\n\n- ขึ้นต้นบรรทัดด้วย # เพื่อทำหัวข้อ\n- ขึ้นต้นด้วย - เพื่อทำรายการ\n- กดเปิดปากกา แล้วขีดหรือวาดทับบนกระดาษได้เลย\n\nEnglish works too, 1234567890 และ ๑๒๓๔๕๖๗๘๙๐",
  "# Notes before tomorrow's exam\nType on the left and handwriting appears on the paper. Matching letters close together never look exactly alike, just like your own writing\n\n- Start a line with # for a heading\n- Start with - for a list\n- Open the pen to write or draw over the paper\n\nภาษาไทยก็ได้ 1234567890 และ ๑๒๓๔๕๖๗๘๙๐",
);

export const newDoc = (parts: Partial<Doc> = {}): Doc => ({
  id: crypto.randomUUID(),
  title: "",
  updatedAt: Date.now(),
  deletedAt: null,
  text: "",
  look: LOOK,
  strokes: [],
  boxes: [],
  comments: [],
  notes: [],
  items: [],
  pages: 1,
  folder: "",
  sets: [],
  ...parts,
});

const toPageNotes = (value: unknown): PageNote[] =>
  (Array.isArray(value) ? (value as unknown[]) : [])
    .filter((note): note is PageNote => {
      const { id, page, text } = (note ?? {}) as Partial<PageNote>;
      return (
        typeof id === "string" &&
        typeof text === "string" &&
        Number.isInteger(page) &&
        (page as number) >= 0 &&
        (page as number) < MAX_PAGES
      );
    })
    .slice(0, MAX_PAGES)
    .map(({ id, page, text }) => ({ id, page, text: text.slice(0, MAX_PAGE_NOTE) }));

const toBoxes = (value: unknown): Box[] =>
  (Array.isArray(value) ? (value as unknown[]) : [])
    .filter((box): box is Box => {
      const { id, page, x, y, text, w } = (box ?? {}) as Partial<Box>;
      return (
        (w === undefined || (Number.isFinite(w) && w > 0 && w <= 2000)) &&
        typeof id === "string" &&
        typeof text === "string" &&
        [page, x, y].every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 2000)
      );
    })
    .slice(0, MAX_BOXES)
    .map((box) => ({ ...box, text: box.text.slice(0, MAX_BOX_TEXT) }));

/** Work from storage: anything unusable becomes the default. */
function toComments(value: unknown): Comment[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_COMMENTS).flatMap((one: unknown): Comment[] => {
    const c = (typeof one === "object" && one ? one : {}) as Partial<Comment>;
    const { id, page, x, y, text } = c;
    if (typeof id !== "string" || typeof text !== "string") return [];
    if (!Number.isInteger(page) || (page as number) < 0 || (page as number) >= MAX_PAGES) return [];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
    return [
      {
        id,
        page: page as number,
        x: x as number,
        y: y as number,
        text: text.slice(0, MAX_COMMENT),
      },
    ];
  });
}

export function toDoc(value: unknown): Doc {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Doc>;
  if (typeof raw.text !== "string") return newDoc({ text: SAMPLE });
  return newDoc({
    ...(typeof raw.id === "string" && { id: raw.id }),
    title: typeof raw.title === "string" ? raw.title.slice(0, 80) : "",
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
    deletedAt: typeof raw.deletedAt === "number" ? raw.deletedAt : null,
    text: raw.text,
    look: toLook(raw.look),
    strokes: toStrokes(raw.strokes),
    boxes: toBoxes(raw.boxes),
    comments: toComments(raw.comments),
    notes: toPageNotes(raw.notes),
    items: toItems(raw.items),
    pages: Number.isInteger(raw.pages) ? Math.min(MAX_PAGES, Math.max(1, raw.pages as number)) : 1,
    folder: typeof raw.folder === "string" ? raw.folder.slice(0, 40) : "",
    sets: Array.isArray(raw.sets) ? raw.sets.filter((id) => typeof id === "string") : [],
  });
}

export const titleOf = (doc: Doc) =>
  doc.title.trim() ||
  doc.text
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s*(#{1,6}|[-*•]|\d{1,3}\.)\s+/, "")
        .replaceAll("==", "")
        .trim(),
    )
    .find(Boolean)
    ?.slice(0, 40) ||
  tr("ไม่มีชื่อ", "Untitled");

/** Thai text files from older Windows programs are not UTF-8. */
export function decodeText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-874").decode(bytes);
  }
}

/** Puts == around every line of the selected words, or takes them away when they are there. */
export const highlight = (picked: string) =>
  picked.includes("==")
    ? picked.replaceAll("==", "")
    : picked.replace(/^((?:#|[-*•]|\d{1,3}\.)\s+)?(\S.*)$/gm, "$1==$2==");

/** Every match of `find` in the text and the boxes, swapped for `to` without going over a limit. */
export function swap(doc: Pick<Doc, "text" | "boxes">, find: string, to: string) {
  const put = (text: string, max: number) =>
    find ? text.split(find).join(to).slice(0, max) : text;
  return {
    text: put(doc.text, MAX_TEXT),
    boxes: doc.boxes.map((box) => ({ ...box, text: put(box.text, MAX_BOX_TEXT) })),
  };
}
