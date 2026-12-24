/** Every file the app can make from a drawn page, with a line on what each one is for. */
import { download, toImage, toPdf, toPng } from "./pen";
import { tr } from "./lang";

export const FORMATS = [
  "png",
  "jpg",
  "webp",
  "pdf",
  "svg",
  "copy",
  "share",
  "video",
  "txt",
] as const;
export type Format = (typeof FORMATS)[number];

export const formatInfo = (): Record<Format, [name: string, use: string]> => ({
  png: ["PNG", tr("ภาพคมชัด ส่งในแชทหรือใส่สไลด์", "Sharp picture for chats and slides")],
  jpg: ["JPEG", tr("ไฟล์เล็ก เปิดได้ทุกเครื่อง โพสต์โซเชียล", "Small file that opens anywhere")],
  webp: ["WebP", tr("เล็กที่สุด เหมาะกับใส่เว็บ", "Smallest picture, for websites")],
  pdf: ["PDF", tr("สั่งพิมพ์ ส่งงาน ส่งอาจารย์", "Printing and handing in")],
  svg: [
    "SVG",
    tr("ขยายไม่แตก เอาไปแต่งต่อใน Figma หรือ Canva", "Never blurs; edit in Figma or Canva"),
  ],
  copy: [
    tr("คัดลอก", "Copy"),
    tr("กด Ctrl+V วางในแชทหรือเอกสารได้เลย", "Paste straight into a chat or a document"),
  ],
  share: [
    "GoodNotes",
    tr("ส่งเข้า GoodNotes หรือแอปอื่นบน iPad", "Send to GoodNotes or another iPad app"),
  ],
  video: [
    tr("วิดีโอ", "Video"),
    tr("การ์ดขยับได้ ยาวไม่เกิน 15 วินาที", "Moving card, 15 seconds at most"),
  ],
  txt: [
    tr("ข้อความ", "Text"),
    tr("เฉพาะตัวอักษรที่พิมพ์ แก้ต่อได้ทุกโปรแกรม", "Just the typed words, editable anywhere"),
  ],
});

const TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

/** Pictures, PDF, SVG, clipboard and share sheet of drawn pages. */
export async function exportSvg(
  pages: string[],
  size: { width: number; height: number },
  format: Exclude<Format, "video" | "txt">,
  name: string,
) {
  const [first = ""] = pages;
  if (format === "copy") {
    // the promise goes in unresolved: Safari only copies inside the click itself
    await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(first, size) })]);
  } else if (format === "pdf" || format === "share") {
    const blob = await toPdf(pages, size);
    const files = [new File([blob], `${name}.pdf`, { type: blob.type })];
    if (format === "share" && "canShare" in navigator && navigator.canShare({ files }))
      await navigator.share({ files });
    else download(blob, `${name}.pdf`);
  } else {
    for (const [i, svg] of pages.entries()) {
      const file = `${name}${pages.length > 1 ? `-${i + 1}` : ""}.${format}`;
      download(
        format === "svg"
          ? new Blob([svg], { type: "image/svg+xml" })
          : await toImage(svg, size, TYPES[format]),
        file,
      );
    }
  }
}
