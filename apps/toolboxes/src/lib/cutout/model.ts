/// BiRefNet_lite (MIT, ZhengPeng7) exported to ONNX by onnx-community. Pinned to one revision and
/// checked by SHA-256 before use, then kept in Cache Storage so the 224 MB file downloads once.

export const MODEL = {
  url: "https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/onnx/model.onnx",
  bytes: 224_005_088,
  sha256: "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333",
  input: "input_image",
  output: "output_image",
} as const;

const CACHE = "cutout-model-v1";

const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

async function verified(bytes: ArrayBuffer) {
  return hex(await crypto.subtle.digest("SHA-256", bytes)) === MODEL.sha256;
}

/** true when the model is already on this device (no download needed) */
export async function isCached() {
  try {
    return Boolean(await (await caches.open(CACHE)).match(MODEL.url));
  } catch {
    return false;
  }
}

/** the model bytes: from the cache, or downloaded with progress (0..1) and cached when the hash matches */
export async function loadModel(onProgress: (fraction: number) => void): Promise<ArrayBuffer> {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = await cache?.match(MODEL.url);
  if (hit) {
    const bytes = await hit.arrayBuffer();
    if (await verified(bytes)) return bytes;
    await cache?.delete(MODEL.url);
  }

  // Hugging Face answers 404 without CORS headers to any *.workers.dev Referer, so send none
  const res = await fetch(MODEL.url, { referrerPolicy: "no-referrer" });
  if (!res.ok || !res.body) throw new Error(`โหลดโมเดลไม่สำเร็จ (HTTP ${res.status})`);
  const out = new Uint8Array(MODEL.bytes);
  const reader = res.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > out.length) throw new Error("ไฟล์โมเดลใหญ่กว่าที่ควรเป็น");
    out.set(value, got);
    got += value.length;
    onProgress(got / MODEL.bytes);
  }
  if (got !== MODEL.bytes || !(await verified(out.buffer))) {
    throw new Error("ไฟล์โมเดลไม่ตรงกับต้นฉบับ ลองใหม่อีกครั้ง");
  }
  await cache
    ?.put(MODEL.url, new Response(out, { headers: { "content-type": "application/octet-stream" } }))
    .catch(() => {
      // storage full or blocked: the model still works this time, it just downloads again next time
    });
  return out.buffer;
}
