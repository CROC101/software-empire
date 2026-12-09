import { expose, transfer, validated } from "@empire/core/worker";
import { z } from "zod";
import {
  boundingBox,
  decontaminate,
  grey,
  guidedFilter,
  MAX_PIXELS,
  refine,
  resize,
  sigmoid,
  stretch,
  toTensor,
  type Box,
} from "./matte";
import { forgetOldModels, isCached, loadModel, MODELS, type Quality } from "./model";
import type * as OrtWasm from "onnxruntime-web/wasm";
import jspiWasm from "onnxruntime-web/ort-wasm-simd-threaded.jspi.wasm?url";
import plainWasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

/// Background remover worker. The photo never leaves the device: the model runs here (WebGPU when
/// the browser has it, otherwise the CPU through WebAssembly) and every edit replays on stored pixels.

/** the mask is refined at this long side, then scaled up to the photo with smoothing */
const WORK_SIDE = 2048;

type Backend = "webgpu" | "wasm";
type Session = {
  run: (feeds: Record<string, unknown>) => Promise<Record<string, { data: unknown }>>;
  release: () => Promise<void>;
};
type Ort = typeof OrtWasm;
type Engine = { session: Session; ort: Ort; backend: Backend };

// one model in memory at a time: switching quality releases the other
let engine: { quality: Quality; ready: Promise<Engine> } | undefined;
void forgetOldModels();

async function webgpuReady() {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  // ORT's WebGPU build without asyncify needs JSPI (Chrome / Edge 137+)
  if (!gpu || !("Suspending" in WebAssembly)) return false;
  return Boolean(await gpu.requestAdapter().catch(() => null));
}

async function open(bytes: ArrayBuffer, quality: Quality): Promise<Engine> {
  if (await webgpuReady()) {
    try {
      const ort = (await import("onnxruntime-web/jspi")) as unknown as Ort;
      ort.env.wasm.wasmPaths = { wasm: jspiWasm };
      ort.env.wasm.numThreads = 1;
      const session = await ort.InferenceSession.create(bytes, { executionProviders: ["webgpu"] });
      return { session: session as unknown as Session, ort, backend: "webgpu" };
    } catch {
      // driver or shader trouble: the CPU path below still works, only slower
    }
  }
  // the fp16 model is too slow and too big for the CPU path
  if (quality === "fine") throw new Error("โหมดละเอียดต้องใช้การ์ดจอ (WebGPU) ลองโหมดเร็วแทน");
  const ort = await import("onnxruntime-web/wasm");
  ort.env.wasm.wasmPaths = { wasm: plainWasm };
  // no cross-origin isolation on this site, so threads are not available
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
  return { session: session as unknown as Session, ort, backend: "wasm" };
}

function load(quality: Quality, onProgress: (fraction: number) => void) {
  if (engine?.quality === quality) return engine.ready;
  void engine?.ready.then((old) => old.session.release()).catch(() => {});
  const ready = loadModel(quality, onProgress)
    .then((bytes) => open(bytes, quality))
    .catch((error: unknown) => {
      if (engine?.ready === ready) engine = undefined;
      throw error;
    });
  engine = { quality, ready };
  return ready;
}

function context(width: number, height: number) {
  const ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("เบราว์เซอร์นี้วาดรูปในเบื้องหลังไม่ได้");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

function pixels(source: CanvasImageSource, width: number, height: number) {
  const ctx = context(width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

// state of the photo being edited
let photo: {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  work: { width: number; height: number; rgba: Uint8ClampedArray; alpha: Uint8ClampedArray };
} | null = null;

const cutInput = z.object({ bitmap: z.instanceof(ImageBitmap), quality: z.enum(["fast", "fine"]) });

async function cut(
  { bitmap, quality }: z.output<typeof cutInput>,
  onProgress: (stage: string, fraction: number) => void,
) {
  const model = MODELS[quality];
  const { session, ort, backend } = await load(quality, (f) => onProgress("download", f));
  onProgress("cut", 0);

  const shrink = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)));
  const width = Math.max(1, Math.round(bitmap.width * shrink));
  const height = Math.max(1, Math.round(bitmap.height * shrink));
  const rgba = pixels(bitmap, width, height);

  const size = model.size;
  const tensor = new ort.Tensor("float32", toTensor(pixels(bitmap, size, size), size), [
    1,
    3,
    size,
    size,
  ]);
  const result = await session.run({ [model.input]: tensor });
  const raw = result[model.output].data as Float32Array;
  const prob = model.logits ? sigmoid(raw) : stretch(raw);
  onProgress("cut", 0.6);

  // refine at work size: guided by the photo so the edge follows hair, not the model's coarse grid
  const ws = Math.min(1, WORK_SIDE / Math.max(width, height));
  const ww = Math.max(1, Math.round(width * ws));
  const wh = Math.max(1, Math.round(height * ws));
  const workRgba = pixels(bitmap, ww, wh);
  bitmap.close();
  const coarse = resize(prob, size, size, ww, wh);
  const r = Math.max(2, Math.round(Math.max(ww, wh) / 400));
  const fine = guidedFilter(grey(workRgba), coarse, ww, wh, r, 1e-3);
  const alpha = new Uint8ClampedArray(ww * wh);
  for (let i = 0; i < alpha.length; i++) alpha[i] = fine[i] * 255;

  photo = { width, height, rgba, work: { width: ww, height: wh, rgba: workRgba, alpha } };
  onProgress("cut", 1);
  return { width, height, backend, downscaled: shrink < 1 };
}

const stroke = z.object({
  mode: z.enum(["keep", "erase"]),
  size: z.number().min(1).max(2000),
  points: z
    .array(z.tuple([z.number(), z.number()]))
    .min(1)
    .max(20_000),
});
const renderInput = z.object({
  shift: z.number().min(-40).max(40),
  feather: z.number().min(0).max(40),
  clean: z.boolean(),
  strokes: z.array(stroke).max(500),
});

/** alpha at work size after the edge controls and the brush strokes, drawn white on a canvas */
function workMatte({ shift, feather, strokes }: z.output<typeof renderInput>) {
  if (!photo) throw new Error("ยังไม่มีรูป เลือกรูปก่อน");
  const { work, width } = photo;
  const px = Math.max(1, Math.max(work.width, work.height) / 1000);
  const refined = refine(work.alpha, work.width, work.height, shift * px, feather * px);

  const ctx = context(work.width, work.height);
  const image = new ImageData(work.width, work.height);
  for (let i = 0; i < refined.length; i++) {
    image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = 255;
    image.data[i * 4 + 3] = refined[i];
  }
  ctx.putImageData(image, 0, 0);

  // strokes come in photo coordinates; replayed in order so a later erase beats an earlier keep
  const k = work.width / width;
  ctx.strokeStyle = ctx.fillStyle = "#fff";
  ctx.lineCap = ctx.lineJoin = "round";
  for (const s of strokes) {
    ctx.globalCompositeOperation = s.mode === "keep" ? "source-over" : "destination-out";
    ctx.lineWidth = s.size * k;
    ctx.filter = `blur(${Math.max(0.5, s.size * k * 0.12)}px)`;
    ctx.beginPath();
    const [x0, y0] = s.points[0];
    ctx.moveTo(x0 * k, y0 * k);
    // a single tap still leaves a dot
    if (s.points.length === 1) ctx.lineTo(x0 * k + 0.01, y0 * k);
    for (const [x, y] of s.points.slice(1)) ctx.lineTo(x * k, y * k);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  return ctx;
}

function alphaOf(data: Uint8ClampedArray) {
  const a = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3];
  return a;
}

function fullAlpha(matte: OffscreenCanvasRenderingContext2D) {
  if (!photo) throw new Error("ยังไม่มีรูป เลือกรูปก่อน");
  const up = context(photo.width, photo.height);
  up.drawImage(matte.canvas, 0, 0, photo.width, photo.height);
  return alphaOf(up.getImageData(0, 0, photo.width, photo.height).data);
}

function render(settings: z.output<typeof renderInput>) {
  if (!photo) throw new Error("ยังไม่มีรูป เลือกรูปก่อน");
  const { width, height, work } = photo;
  const matte = workMatte(settings);
  const workAlpha = alphaOf(matte.getImageData(0, 0, work.width, work.height).data);
  const alpha = fullAlpha(matte);

  const out = new ImageData(new Uint8ClampedArray(photo.rgba), width, height);
  if (settings.clean) {
    decontaminate(
      out.data,
      alpha,
      width,
      height,
      { rgba: work.rgba, alpha: workAlpha, width: work.width, height: work.height },
      Math.max(2, Math.round(Math.max(work.width, work.height) / 160)),
    );
  }
  for (let i = 0; i < alpha.length; i++) out.data[i * 4 + 3] = alpha[i];
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")?.putImageData(out, 0, 0);
  const bitmap = canvas.transferToImageBitmap();

  const b = boundingBox(workAlpha, work.width, work.height);
  const s = width / work.width;
  const box: Box | null = b && {
    x: Math.max(0, Math.floor(b.x * s)),
    y: Math.max(0, Math.floor(b.y * s)),
    width: Math.min(width, Math.ceil(b.width * s)),
    height: Math.min(height, Math.ceil(b.height * s)),
  };
  return transfer({ bitmap, box }, [bitmap]);
}

/** the mask alone as a black and white PNG at photo size */
async function mask(settings: z.output<typeof renderInput>) {
  if (!photo) throw new Error("ยังไม่มีรูป เลือกรูปก่อน");
  const alpha = fullAlpha(workMatte(settings));
  const out = new ImageData(photo.width, photo.height);
  for (let i = 0; i < alpha.length; i++) {
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = alpha[i];
    out.data[i * 4 + 3] = 255;
  }
  const canvas = new OffscreenCanvas(photo.width, photo.height);
  canvas.getContext("2d")?.putImageData(out, 0, 0);
  return canvas.convertToBlob({ type: "image/png" });
}

const api = {
  /** whether the model is on this device already, so the page can warn before a big download */
  cached: (quality: Quality) => isCached(quality),
  backend: () => webgpuReady().then((ok): Backend => (ok ? "webgpu" : "wasm")),
  cut: (raw: unknown, onProgress: (stage: string, fraction: number) => void) =>
    validated(cutInput, (parsed) => cut(parsed, onProgress))(raw),
  render: (raw: unknown) => validated(renderInput, render)(raw),
  mask: (raw: unknown) => validated(renderInput, mask)(raw),
};

export type CutoutApi = typeof api;

expose(api);
