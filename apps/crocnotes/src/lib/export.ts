/** Every file the app can make from a drawn page, with a line on what each one is for. */
import { encodeGif } from "./office/gif";
import { buildPptx } from "./office/pptx";
import { download, toImage, toPdf, toPng } from "./pen";
import { tr } from "./lang";
import { extension, recorderType } from "./video";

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
  "md",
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
    tr(
      "คลิปพลิกทีละหน้า หรือการ์ดขยับได้ ลงโซเชียล",
      "Clip that turns the pages, or a moving card, for social posts",
    ),
  ],
  md: [
    "Markdown",
    tr(
      "ข้อความพร้อมกล่องข้อความ ให้ AI อ่านต่อได้",
      "Text and text boxes, ready for an AI to read",
    ),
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
  format: Exclude<Format, "txt" | "md">,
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
  } else if (format === "video") {
    const clip = await toVideo(pages, size);
    download(clip, `${name}.${extension(clip.type)}`);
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
    const image = await picture(svg, size);
    brush.drawImage(image, 0, 0, canvas.width, canvas.height);
    frames.push({ data: brush.getImageData(0, 0, canvas.width, canvas.height).data, delay: 1500 });
  }
  const bytes = encodeGif(canvas.width, canvas.height, frames);
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

async function picture(svg: string, size: { width: number; height: number }) {
  const image = new Image();
  image.src = URL.createObjectURL(await toPng(svg, size));
  await image.decode();
  URL.revokeObjectURL(image.src);
  return image;
}

/** Two seconds a page, each fading in over the last one. */
async function toVideo(pages: string[], size: { width: number; height: number }) {
  const scale = Math.min(1, 1280 / Math.max(size.width, size.height));
  const canvas = document.createElement("canvas");
  // H.264 takes even sides only
  canvas.width = Math.round((size.width * scale) / 2) * 2;
  canvas.height = Math.round((size.height * scale) / 2) * 2;
  const brush = canvas.getContext("2d");
  if (!brush) throw new Error("no canvas");
  const type = recorderType();
  const images = [];
  for (const svg of pages) images.push(await picture(svg, size));
  brush.fillStyle = "#fff";
  brush.fillRect(0, 0, canvas.width, canvas.height);
  const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type });
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => parts.push(e.data);
  const stopped = new Promise((done) => (recorder.onstop = done));
  recorder.start();
  // shortcut: records in real time and a hidden tab slows the timer; WebCodecs if long documents matter
  for (const image of images)
    for (let tick = 1; tick <= 40; tick++) {
      brush.globalAlpha = Math.min(1, tick / 8);
      brush.drawImage(image, 0, 0, canvas.width, canvas.height);
      await new Promise((done) => setTimeout(done, 50));
    }
  recorder.stop();
  await stopped;
  return new Blob(parts, { type });
}
