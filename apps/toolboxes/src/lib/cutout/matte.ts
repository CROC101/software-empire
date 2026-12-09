/// Pixel maths for the background remover. Pure functions on typed arrays, so they run in the worker
/// and in unit tests alike. Alpha arrays hold one value per pixel (0..255 or 0..1), row by row.

/** biggest image we keep at full size (12 MP); larger photos are scaled down first.
 * Every edit holds a few copies of the photo, so 16 MP ran phones and small laptops out of memory. */
export const MAX_PIXELS = 12_000_000;

const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

/** RGBA pixels already resized to size² → the model's NCHW input, ImageNet-normalised */
export function toTensor(rgba: Uint8ClampedArray, size: number): Float32Array {
  const plane = size * size;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) out[c * plane + i] = (rgba[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  }
  return out;
}

/** model logits → probabilities 0..1 */
export function sigmoid(logits: Float32Array): Float32Array {
  const out = new Float32Array(logits.length);
  for (let i = 0; i < logits.length; i++) out[i] = 1 / (1 + Math.exp(-logits[i]));
  return out;
}

/** probabilities on any scale → 0..1 by their own min and max (U²-Net's output, as rembg does) */
export function stretch(p: Float32Array): Float32Array {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of p) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const span = hi - lo || 1;
  return p.map((v) => (v - lo) / span);
}

/** bilinear resize of a single-channel image (pixel centres aligned, edges clamped) */
export function resize(src: Float32Array, sw: number, sh: number, dw: number, dh: number) {
  const out = new Float32Array(dw * dh);
  const fx = sw / dw;
  const fy = sh / dh;
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(Math.max((y + 0.5) * fy - 0.5, 0), sh - 1);
    const y0 = Math.floor(sy);
    const y1 = Math.min(y0 + 1, sh - 1);
    const ty = sy - y0;
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(Math.max((x + 0.5) * fx - 0.5, 0), sw - 1);
      const x0 = Math.floor(sx);
      const x1 = Math.min(x0 + 1, sw - 1);
      const tx = sx - x0;
      const top = src[y0 * sw + x0] * (1 - tx) + src[y0 * sw + x1] * tx;
      const bottom = src[y1 * sw + x0] * (1 - tx) + src[y1 * sw + x1] * tx;
      out[y * dw + x] = top * (1 - ty) + bottom * ty;
    }
  }
  return out;
}

type Plane = Float32Array | Uint8ClampedArray;

// running mean along one axis; the window shrinks at the edges instead of reading outside
function blurLine(
  src: Plane,
  dst: Plane,
  n: number,
  lines: number,
  r: number,
  step: number,
  lineStep: number,
) {
  for (let l = 0; l < lines; l++) {
    const base = l * lineStep;
    let sum = 0;
    let count = 0;
    for (let i = 0; i <= Math.min(r, n - 1); i++) {
      sum += src[base + i * step];
      count++;
    }
    for (let i = 0; i < n; i++) {
      dst[base + i * step] = sum / count;
      if (i + r + 1 < n) {
        sum += src[base + (i + r + 1) * step];
        count++;
      }
      if (i - r >= 0) {
        sum -= src[base + (i - r) * step];
        count--;
      }
    }
  }
}

/** box blur with radius r, O(pixels) whatever the radius; returns the same array type */
export function boxBlur<T extends Plane>(src: T, w: number, h: number, r: number): T {
  const make = () => new (src.constructor as new (n: number) => T)(w * h);
  if (r < 1) return src.slice() as T;
  const tmp = make();
  const out = make();
  blurLine(src, tmp, w, h, r, 1, w);
  blurLine(tmp, out, h, w, r, w, 1);
  return out;
}

/**
 * Guided filter (He et al.): smooths the mask p but keeps the edges the guide I has, so a coarse
 * mask snaps to hair and fur edges of the photo. I is grey 0..1, p is 0..1, both w×h.
 */
export function guidedFilter(
  I: Float32Array,
  p: Float32Array,
  w: number,
  h: number,
  r: number,
  eps: number,
) {
  const n = w * h;
  const Ip = new Float32Array(n);
  const II = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    Ip[i] = I[i] * p[i];
    II[i] = I[i] * I[i];
  }
  const meanI = boxBlur(I, w, h, r);
  const meanP = boxBlur(p, w, h, r);
  const corrIp = boxBlur(Ip, w, h, r);
  const corrII = boxBlur(II, w, h, r);
  // reuse the product buffers for the coefficients
  const a = Ip;
  const b = II;
  for (let i = 0; i < n; i++) {
    const varI = corrII[i] - meanI[i] * meanI[i];
    const covIp = corrIp[i] - meanI[i] * meanP[i];
    a[i] = covIp / (varI + eps);
    b[i] = meanP[i] - a[i] * meanI[i];
  }
  const meanA = boxBlur(a, w, h, r);
  const meanB = boxBlur(b, w, h, r);
  const q = meanA;
  for (let i = 0; i < n; i++) q[i] = Math.min(1, Math.max(0, meanA[i] * I[i] + meanB[i]));
  return q;
}

/** RGBA → grey 0..1 (Rec. 601 luma), the guide for guidedFilter */
export function grey(rgba: Uint8ClampedArray): Float32Array {
  const out = new Float32Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++) {
    out[i] = (0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]) / 255;
  }
  return out;
}

/**
 * Edge controls on a 0..255 alpha: shift > 0 grows the subject by about shift/2 px, < 0 shrinks it;
 * feather softens the edge over about 2×feather px. Zero for both returns an equal copy.
 */
export function refine(
  alpha: Uint8ClampedArray,
  w: number,
  h: number,
  shift: number,
  feather: number,
) {
  let a = alpha;
  if (shift !== 0) {
    const b = boxBlur(a, w, h, Math.abs(Math.round(shift)));
    const out = new Uint8ClampedArray(a.length);
    for (let i = 0; i < a.length; i++) {
      out[i] = shift > 0 ? Math.max(a[i], b[i] * 2) : Math.min(a[i], b[i] * 2 - 255);
    }
    a = out;
  }
  if (feather >= 1) {
    const r = Math.round(feather);
    a = boxBlur(boxBlur(a, w, h, r), w, h, r);
  }
  return a === alpha ? alpha.slice() : a;
}

export type Box = { x: number; y: number; width: number; height: number };

/** tight box around pixels whose alpha is above the threshold; null when nothing is kept */
export function boundingBox(
  alpha: Uint8ClampedArray,
  w: number,
  h: number,
  threshold = 24,
): Box | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alpha[y * w + x] > threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * Colour decontamination by blur fusion (Germer et al. 2021): estimates the true foreground colour of
 * semi-transparent edge pixels so a green-screen fringe or the old wall colour doesn't show around hair
 * on a new background. The estimates come from a small copy (lw×lh) because they are blurry anyway;
 * only pixels with 0 < alpha < 255 of the full-size rgba are rewritten, in place.
 */
export function decontaminate(
  rgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  w: number,
  h: number,
  small: { rgba: Uint8ClampedArray; alpha: Uint8ClampedArray; width: number; height: number },
  r: number,
) {
  const { width: lw, height: lh } = small;
  const n = lw * lh;
  const a = new Float32Array(n);
  const inv = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = small.alpha[i] / 255;
    inv[i] = 1 - a[i];
  }
  const blurA = boxBlur(a, lw, lh, r);
  const blurInv = boxBlur(inv, lw, lh, r);
  const fg: Float32Array[] = [];
  const bg: Float32Array[] = [];
  const ch = new Float32Array(n);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < n; i++) ch[i] = small.rgba[i * 4 + c] * a[i];
    const f = boxBlur(ch, lw, lh, r);
    for (let i = 0; i < n; i++) ch[i] = small.rgba[i * 4 + c] * inv[i];
    const b = boxBlur(ch, lw, lh, r);
    for (let i = 0; i < n; i++) {
      f[i] = blurA[i] > 1e-4 ? f[i] / blurA[i] : 0;
      b[i] = blurInv[i] > 1e-4 ? b[i] / blurInv[i] : 0;
    }
    fg.push(f);
    bg.push(b);
  }

  for (let y = 0; y < h; y++) {
    const sy = Math.min(lh - 1, Math.floor((y * lh) / h));
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const al = alpha[p];
      if (al === 0 || al === 255) continue;
      const s = sy * lw + Math.min(lw - 1, Math.floor((x * lw) / w));
      const t = al / 255;
      for (let c = 0; c < 3; c++) {
        const F = fg[c][s];
        const B = bg[c][s];
        rgba[p * 4 + c] = F + t * (rgba[p * 4 + c] - t * F - (1 - t) * B);
      }
    }
  }
}

export type Preset = "original" | "subject" | "1:1" | "4:5" | "9:16";
export type Frame = { width: number; height: number; dx: number; dy: number };

/**
 * Output canvas for a layout preset: the photo as it is, or a frame around the subject with padding
 * (a fraction of the subject's long side) stretched to the ratio. dx/dy place the photo's origin.
 */
export function frame(preset: Preset, w: number, h: number, box: Box | null, pad: number): Frame {
  if (preset === "original" || !box) return { width: w, height: h, dx: 0, dy: 0 };
  const p = Math.round(Math.max(box.width, box.height) * pad);
  let width = box.width + 2 * p;
  let height = box.height + 2 * p;
  if (preset !== "subject") {
    const [rw, rh] = preset.split(":").map(Number);
    if (width / height > rw / rh) height = Math.round((width * rh) / rw);
    else width = Math.round((height * rw) / rh);
  }
  return {
    width,
    height,
    dx: Math.round((width - box.width) / 2 - box.x),
    dy: Math.round((height - box.height) / 2 - box.y),
  };
}
