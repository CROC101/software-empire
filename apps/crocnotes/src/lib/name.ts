import { tr } from "./lang";
/** The name people see. Browser storage keys still start with "goodnotes": renaming them would hide saved work. */
export const NAME = "CrocNotes";
export const ABOUT = tr(
  "พิมพ์ข้อความแล้วได้ลายมือภาษาไทยบนกระดาษ A4 ใช้ลายมือของตัวเองได้ เขียนทับด้วยปากกาได้ และให้ AI เรียกใช้ผ่าน MCP",
  "Type and get Thai handwriting on A4 paper. Use your own handwriting, write over it with a pen, and let AI call it through MCP",
);

/** A saved file is named after the first line of the note, so two notes can be told apart. */
export function fileName(text: string): string {
  const first = text.trim().split("\n")[0] ?? "";
  const clean = first.replace(/[\\/:*?"<>|]+/g, " ").trim();
  return Array.from(clean).slice(0, 40).join("").trim() || NAME;
}
