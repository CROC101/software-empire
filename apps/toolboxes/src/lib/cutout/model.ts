/// Two background-removal models, each checked by SHA-256 before use and kept in Cache Storage.
/// fast: U²-Netp (Apache-2.0, Qin et al., ONNX from rembg), 4.6 MB, served from this site.
/// fine: BiRefNet_lite fp16 (MIT, ZhengPeng7, ONNX by onnx-community), 115 MB, WebGPU only.

export const MODELS = {
  fast: {
    url: "/models/u2netp.onnx",
    bytes: 4_574_861,
    sha256: "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8",
    input: "input.1",
    output: "1959",
    size: 320,
    /** output is already a probability map, only stretched to 0..1 */
    logits: false,
  },
  fine: {
    url: "https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/onnx/model_fp16.onnx",
    bytes: 114_538_221,
    sha256: "d39b897ceb16ae654c1731f3dba0cf9b368d9cae74b5a57459b455cc8bfec402",
    input: "input_image",
    output: "output_image",
    size: 1024,
    logits: true,
  },
} as const;

export type Quality = keyof typeof MODELS;

const CACHE = "cutout-model-v2";
// the 224 MB fp32 model of v1 crashed low-memory devices; free its disk space
const OLD_CACHES = ["cutout-model-v1"];

const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

async function verified(quality: Quality, bytes: ArrayBuffer) {
  return hex(await crypto.subtle.digest("SHA-256", bytes)) === MODELS[quality].sha256;
}

/** true when the model is already on this device (no download needed) */
export async function isCached(quality: Quality) {
  try {
    return Boolean(await (await caches.open(CACHE)).match(MODELS[quality].url));
  } catch {
    return false;
  }
}

/** drops caches of models this page no longer uses */
export async function forgetOldModels() {
  await Promise.all(OLD_CACHES.map((name) => caches.delete(name))).catch(() => {});
}

/** the model bytes: from the cache, or downloaded with progress (0..1) and cached when the hash matches */
export async function loadModel(
  quality: Quality,
  onProgress: (fraction: number) => void,
): Promise<ArrayBuffer> {
  const model = MODELS[quality];
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = await cache?.match(model.url);
  if (hit) {
    const bytes = await hit.arrayBuffer();
    if (await verified(quality, bytes)) return bytes;
    await cache?.delete(model.url);
  }

  // Hugging Face answers 404 without CORS headers to any *.workers.dev Referer, so send none
  const res = await fetch(model.url, { referrerPolicy: "no-referrer" });
  if (!res.ok || !res.body) throw new Error(`โหลดโมเดลไม่สำเร็จ (HTTP ${res.status})`);
  const out = new Uint8Array(model.bytes);
  const reader = res.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > out.length) throw new Error("ไฟล์โมเดลใหญ่กว่าที่ควรเป็น");
    out.set(value, got);
    got += value.length;
    onProgress(got / model.bytes);
  }
  if (got !== model.bytes || !(await verified(quality, out.buffer))) {
    throw new Error("ไฟล์โมเดลไม่ตรงกับต้นฉบับ ลองใหม่อีกครั้ง");
  }
  await cache
    ?.put(model.url, new Response(out, { headers: { "content-type": "application/octet-stream" } }))
    .catch(() => {
      // storage full or blocked: the model still works this time, it just downloads again next time
    });
  return out.buffer;
}
