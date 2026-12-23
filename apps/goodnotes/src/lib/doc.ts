/** The open work: the note, plus the pen lines that stay in this browser. */
import { LOOK } from "./ink";
import { toLook, type Note } from "./link";
import { toStrokes, type Stroke } from "./pen";

export type Doc = Note & { strokes: Stroke[] };

/** About 20 pages: more would make every key press wait. */
export const MAX_TEXT = 20_000;

const SAMPLE = `# จดก่อนสอบพรุ่งนี้
พิมพ์ทางซ้าย ลายมือขึ้นบนกระดาษทันที ตัวอักษรเดียวกันที่อยู่ใกล้กันจะไม่เหมือนกันเป๊ะ เหมือนเราเขียนเอง

- ขึ้นต้นบรรทัดด้วย # เพื่อทำหัวข้อ
- ขึ้นต้นด้วย - เพื่อทำรายการ
- กดเปิดปากกา แล้วขีดหรือวาดทับบนกระดาษได้เลย

English works too, 1234567890 และ ๑๒๓๔๕๖๗๘๙๐`;

/** Work from storage: anything unusable becomes the default. */
export function toDoc(value: unknown): Doc {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Doc>;
  if (typeof raw.text !== "string") return { text: SAMPLE, look: LOOK, strokes: [] };
  return { text: raw.text, look: toLook(raw.look), strokes: toStrokes(raw.strokes) };
}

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
    : picked.replace(/^((?:#|[-*•])\s+)?(\S.*)$/gm, "$1==$2==");
