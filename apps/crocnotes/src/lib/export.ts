/** Every file the app can make from a drawn page, with a line on what each one is for. */
import { encodeGif } from "./office/gif";
import { buildPptx } from "./office/pptx";
import { download, toImage, toPdf, toPng } from "./pen";
import { tr } from "./lang";

export const FORMATS = [
  "png",
  "jpg",
  "webp",
  "pdf",
  "svg",
  "pptx",
  "gif",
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
  pptx: ["PowerPoint", tr("หนึ่งหน้าเป็นหนึ่งสไลด์ เอาไปนำเสนอ", "One slide per page, for talks")],
  gif: [
    "GIF",
    tr("ภาพเคลื่อนไหว พลิกทีละหน้า ส่งในแชทได้", "Moving picture that flips through the pages"),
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
  } else if (format === "pptx") {
    const slides = [];
    // one after another, for the same reason as the PDF
    for (const svg of pages)
      slides.push({ png: new Uint8Array(await (await toPng(svg, size)).arrayBuffer()) });
    download(buildPptx(slides, size, name), `${name}.pptx`);
  } else if (format === "gif") {
    download(await toGif(pages, size), `${name}.gif`);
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

/** Each page is one frame, shrunk so that a chat will take the file. */
async function toGif(pages: string[], size: { width: number; height: number }) {
  const scale = Math.min(1, 800 / Math.max(size.width, size.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(size.width * scale);
  canvas.height = Math.round(size.height * scale);
  const brush = canvas.getContext("2d", { willReadFrequently: true });
  if (!brush) throw new Error("no canvas");
  const frames = [];
  for (const svg of pages) {
    const image = new Image();
    image.src = URL.createObjectURL(await toPng(svg, size));
    await image.decode();
    URL.revokeObjectURL(image.src);
    brush.drawImage(image, 0, 0, canvas.width, canvas.height);
    frames.push({ data: brush.getImageData(0, 0, canvas.width, canvas.height).data, delay: 1500 });
  }
  const bytes = encodeGif(canvas.width, canvas.height, frames);
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}
