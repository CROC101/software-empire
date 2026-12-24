/** Working on the pixels of a picture: trimming, taking the background away, finding its colours. */
import { applyMask, backgroundMask, DEFAULT_BG_OPTIONS } from "./cutout/bg-remove";
import { applyCutout, grabCut, keptMask, refineAlpha, WORK_MAX } from "./cutout/smart-cutout";

/** Percent taken off each side. */
export type Trim = { top: number; right: number; bottom: number; left: number };

export function cropBox(w: number, h: number, { top, right, bottom, left }: Trim) {
  const x = Math.round((w * left) / 100);
  const y = Math.round((h * top) / 100);
  return {
    x,
    y,
    w: Math.max(1, w - x - Math.round((w * right) / 100)),
    h: Math.max(1, h - y - Math.round((h * bottom) / 100)),
  };
}

/** The most used colours, leaving out ones that look alike and pixels you can see through. */
export function colours(data: Uint8ClampedArray, count = 5): string[] {
  const seen = new Map<number, [n: number, r: number, g: number, b: number]>();
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = data.subarray(i, i + 4);
    if (a < 200) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const sum = seen.get(key) ?? [0, 0, 0, 0];
    seen.set(key, [sum[0] + 1, sum[1] + r, sum[2] + g, sum[3] + b]);
  }
  const picked: number[][] = [];
  for (const [n, ...rgb] of [...seen.values()].sort((a, b) => b[0] - a[0])) {
    const next = rgb.map((v) => Math.round(v / n));
    if (picked.every((p) => Math.hypot(...p.map((v, i) => v - (next[i] ?? 0))) > 48)) {
      picked.push(next);
      if (picked.length === count) break;
    }
  }
  return picked.map((p) => `#${p.map((v) => v.toString(16).padStart(2, "0")).join("")}`);
}

async function draw(src: string, max = Infinity) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no canvas");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, context, pixels: context.getImageData(0, 0, canvas.width, canvas.height) };
}

/** webp keeps the see-through parts */
const save = (canvas: HTMLCanvasElement) => canvas.toDataURL("image/webp", 0.85);

export async function crop(src: string, trim: Trim): Promise<string> {
  const { canvas } = await draw(src);
  const box = cropBox(canvas.width, canvas.height, trim);
  const out = document.createElement("canvas");
  out.width = box.w;
  out.height = box.h;
  out.getContext("2d")?.drawImage(canvas, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return save(out);
}

/**
 * "object" finds the thing in the picture; "colour" clears a plain backdrop from the edges in.
 * shortcut: runs on the main thread (about a second), move to a worker if it stutters.
 */
export async function removeBackground(src: string, how: "object" | "colour"): Promise<string> {
  const { canvas, context, pixels } = await draw(src);
  if (how === "colour") {
    const { alpha, background } = backgroundMask(pixels, { ...DEFAULT_BG_OPTIONS, mode: "edges" });
    applyMask(pixels, alpha, background);
  } else {
    const small = (await draw(src, WORK_MAX)).pixels;
    const found = grabCut(small);
    if (found.objects.length === 0) throw new Error("nothing found");
    const coarse = keptMask(found, new Set());
    applyCutout(pixels, refineAlpha(pixels, coarse, found.width, found.height, 2));
  }
  context.putImageData(pixels, 0, 0);
  return save(canvas);
}

export async function paletteOf(src: string): Promise<string[]> {
  return colours((await draw(src, 96)).pixels.data);
}
