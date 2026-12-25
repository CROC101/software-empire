/** Earlier states of each document, kept in this browser, with what changed between them. */
import { toDoc, type Doc } from "./doc";
import { tr } from "./lang";

export type Snapshot = Pick<Doc, "text" | "look" | "strokes" | "boxes" | "items" | "pages">;
export type Version = { id: string; at: number; data: Snapshot };

export const EVERY = 2 * 60_000;
const PER_DOC = 30;
// shortcut: versions share localStorage with the documents; move both to IndexedDB to keep more
const MAX_CHARS = 1_500_000;

export const snapshot = ({ text, look, strokes, boxes, items, pages }: Doc): Snapshot => ({
  text,
  look,
  strokes,
  boxes,
  items,
  pages,
});

export function toVersions(value: unknown): Version[] {
  return (Array.isArray(value) ? (value as Partial<Version>[]) : []).flatMap((raw) =>
    typeof raw.id === "string" && typeof raw.at === "number" && typeof raw.data?.text === "string"
      ? [{ id: raw.id, at: raw.at, data: snapshot(toDoc(raw.data)) }]
      : [],
  );
}

/** Newest last. Gives the same list back when the document has not changed. */
export function record(all: Version[], doc: Doc, at: number): Version[] {
  const data = snapshot(doc);
  const mine = all.filter((v) => v.id === doc.id);
  if (JSON.stringify(mine.at(-1)?.data) === JSON.stringify(data)) return all;
  const dropped = new Set(mine.slice(0, Math.max(0, mine.length + 1 - PER_DOC)));
  const next = [...all.filter((v) => !dropped.has(v)), { id: doc.id, at, data }];
  let size = JSON.stringify(next).length;
  while (size > MAX_CHARS && next.length > 1) size -= JSON.stringify(next.shift()).length + 1;
  return next;
}

export function changes(before: Snapshot | undefined, after: Snapshot): string {
  if (!before) return tr("เริ่มเก็บประวัติ", "Start of the history");
  const counted: [number, string][] = [
    [after.text.length - before.text.length, tr("ตัวอักษร", "characters")],
    [after.strokes.length - before.strokes.length, tr("รอยปากกา", "pen strokes")],
    [after.boxes.length - before.boxes.length, tr("กล่องข้อความ", "text boxes")],
    [after.items.length - before.items.length, tr("ชิ้นส่วน", "pieces")],
    [after.pages - before.pages, tr("หน้า", "pages")],
  ];
  const parts = counted.flatMap(([n, what]) => (n ? [`${what} ${n > 0 ? "+" : ""}${n}`] : []));
  if (JSON.stringify(before.look) !== JSON.stringify(after.look))
    parts.push(tr("ปรับกระดาษหรือลายมือ", "paper or writing settings"));
  return parts.join(", ") || tr("แก้เนื้อหา", "edited");
}
